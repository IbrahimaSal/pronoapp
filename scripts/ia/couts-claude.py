#!/usr/bin/env python3
"""Coût des sessions Claude Code du projet, fil principal et sous-agents, en équivalent API.

Lit les transcriptions locales (~/.claude/projects/<projet>/*.jsonl et */subagents/).
Les sous-agents lancés selon la politique de routage portent une étiquette `[Rn]` dans leur
description : `--par-regle` agrège le coût par règle (docs/ia/routage-modeles.md).

Usage :
  python3 scripts/ia/couts-claude.py                  # toutes les sessions
  python3 scripts/ia/couts-claude.py --depuis 2026-12-06 --sous-agents
  python3 scripts/ia/couts-claude.py --par-regle --json
"""
import argparse
import glob
import json
import os
import re
import sys

# $ par million de tokens. Source : skill claude-api, table « Current Models » (cache 2026-10-06)
# et shared/prompt-caching.md (écriture du cache : x1,25 à 5 min, x2 à 1 h).
# Haiku 5.5 : prix des prompts <= 100K tokens ; lecture du cache supposée à x0,1 (non publiée dans la table).
PRIX = {
    'claude-opus-5-5': {'entree': 4.0, 'sortie': 20.0, 'lecture_cache': 0.20},
    'claude-sonnet-5-5': {'entree': 2.0, 'sortie': 10.0, 'lecture_cache': 0.20},
    'claude-haiku-5-5': {'entree': 0.10, 'sortie': 0.50, 'lecture_cache': 0.01},
    'claude-fable-5-1': {'entree': 10.0, 'sortie': 50.0, 'lecture_cache': 0.25},
}
REGLE = re.compile(r'\[(R\d+)\]')


def dossier_projet():
    return os.path.expanduser('~/.claude/projects/' + os.getcwd().replace('/', '-'))


def lire(chemin):
    """Somme des usages d'un transcript. Renvoie None s'il ne contient aucun message assistant."""
    t = {'tours': 0, 'entree': 0, 'sortie': 0, 'lecture_cache': 0, 'ecriture_5m': 0, 'ecriture_1h': 0,
         'cout': 0.0, 'modeles': set(), 'debut': None, 'fin': None, 'inconnus': set()}
    with open(chemin) as f:
        for ligne in f:
            r = json.loads(ligne)
            m = r.get('message') or {}
            if r.get('type') != 'assistant' or 'usage' not in m:
                continue
            u, modele = m['usage'], m.get('model', '?')
            if modele == '<synthetic>':  # message produit par Claude Code lui-même, sans appel au modèle
                continue
            p = PRIX.get(modele)
            if p is None:
                t['inconnus'].add(modele)
                p = PRIX['claude-opus-5-5']
            detail = u.get('cache_creation') or {}
            e1h = detail.get('ephemeral_1h_input_tokens', 0)
            e5m = u.get('cache_creation_input_tokens', 0) - e1h
            t['tours'] += 1
            t['entree'] += u.get('input_tokens', 0)
            t['sortie'] += u.get('output_tokens', 0)
            t['lecture_cache'] += u.get('cache_read_input_tokens', 0)
            t['ecriture_5m'] += e5m
            t['ecriture_1h'] += e1h
            t['cout'] += (u.get('input_tokens', 0) * p['entree'] + u.get('output_tokens', 0) * p['sortie']
                          + u.get('cache_read_input_tokens', 0) * p['lecture_cache']
                          + e5m * p['entree'] * 1.25 + e1h * p['entree'] * 2) / 1e6
            t['modeles'].add(modele)
            t['debut'] = t['debut'] or r.get('timestamp')
            t['fin'] = r.get('timestamp') or t['fin']
    return t if t['tours'] else None


def sous_agents(session_dir):
    for chemin in sorted(glob.glob(os.path.join(session_dir, 'subagents', 'agent-*.jsonl'))):
        meta = {}
        try:
            with open(chemin.replace('.jsonl', '.meta.json')) as f:
                meta = json.load(f)
        except (OSError, ValueError):
            pass
        t = lire(chemin)
        if t:
            desc = meta.get('description', '')
            regle = REGLE.search(desc)
            yield {'type': meta.get('agentType', '?'), 'description': desc,
                   'regle': regle.group(1) if regle else None, **t}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--projet', default=dossier_projet())
    ap.add_argument('--depuis', help='AAAA-MM-JJ : sessions actives depuis cette date')
    ap.add_argument('--session', help='préfixe d’identifiant de session')
    ap.add_argument('--sous-agents', action='store_true', help='détail de chaque sous-agent')
    ap.add_argument('--par-regle', action='store_true', help='agrégat des sous-agents par règle de routage')
    ap.add_argument('--json', action='store_true')
    a = ap.parse_args()

    sessions, agents, inconnus = [], [], set()
    for chemin in sorted(glob.glob(os.path.join(a.projet, '*.jsonl'))):
        sid = os.path.basename(chemin)[:-6]
        if a.session and not sid.startswith(a.session):
            continue
        t = lire(chemin)
        if not t or (a.depuis and (t['fin'] or '') < a.depuis):
            continue
        subs = list(sous_agents(os.path.join(a.projet, sid)))
        for s in subs:
            s['session'] = sid[:8]
            inconnus |= s['inconnus']
        inconnus |= t['inconnus']
        agents += subs
        sessions.append({'session': sid[:8], 'debut': (t['debut'] or '')[:10], 'tours': t['tours'],
                         'modeles': sorted(t['modeles']), 'cout_principal': round(t['cout'], 2),
                         'sous_agents': len(subs), 'cout_sous_agents': round(sum(s['cout'] for s in subs), 2)})

    regles = {}
    for s in agents:
        g = regles.setdefault(s['regle'] or 'sans-regle', {'n': 0, 'cout': 0.0, 'tours': 0, 'modeles': set()})
        g['n'] += 1
        g['cout'] += s['cout']
        g['tours'] += s['tours']
        g['modeles'] |= s['modeles']

    if a.json:
        json.dump({'sessions': sessions,
                   'sous_agents': [{k: (sorted(v) if isinstance(v, set) else v) for k, v in s.items()} for s in agents],
                   'par_regle': {k: {'n': g['n'], 'cout_moyen': round(g['cout'] / g['n'], 2),
                                     'tours_moyens': round(g['tours'] / g['n'], 1), 'modeles': sorted(g['modeles'])}
                                 for k, g in regles.items()},
                   'modeles_inconnus': sorted(inconnus)}, sys.stdout, ensure_ascii=False, indent=2)
        print()
        return

    print(f"{'session':9} {'début':10} {'tours':>6} {'principal':>10} {'sous-ag.':>8} {'coût s-a':>9}  modèles")
    for s in sessions:
        print(f"{s['session']:9} {s['debut']:10} {s['tours']:>6} {s['cout_principal']:>9.2f}$ {s['sous_agents']:>8} "
              f"{s['cout_sous_agents']:>8.2f}$  {','.join(s['modeles'])}")
    cp = sum(s['cout_principal'] for s in sessions)
    cs = sum(s['cout_sous_agents'] for s in sessions)
    if cp + cs:
        print(f"TOTAL principal {cp:.2f}$  sous-agents {cs:.2f}$ ({cs / (cp + cs):.0%})")
    if a.sous_agents:
        print()
        for s in agents:
            print(f"{s['cout']:>6.2f}$ {s['tours']:>4} tours  {s['session']}  {s['type']:16} "
                  f"{','.join(sorted(s['modeles'])):18} {s['description']}")
    if a.par_regle:
        print()
        for k, g in sorted(regles.items()):
            print(f"{k:11} n={g['n']:<3} coût moyen {g['cout'] / g['n']:.2f}$  tours moyens "
                  f"{g['tours'] / g['n']:.0f}  {','.join(sorted(g['modeles']))}")
    if inconnus:
        print(f"\nModèles absents de la table de prix (comptés au prix d'Opus 5.5) : {', '.join(sorted(inconnus))}",
              file=sys.stderr)


if __name__ == '__main__':
    main()
