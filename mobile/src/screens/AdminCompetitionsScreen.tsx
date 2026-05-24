import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  ScrollView,
  RefreshControl,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { adminService, ActiveCompetition, SearchResult } from '../services/admin.service';

type Tab = 'actives' | 'rechercher';
type Sport = 'FOOTBALL' | 'BASKETBALL' | 'TENNIS';

const SPORTS: Sport[] = ['FOOTBALL', 'BASKETBALL', 'TENNIS'];

const SPORT_LABELS: Record<Sport, string> = {
  FOOTBALL: '⚽ Football',
  BASKETBALL: '🏀 Basketball',
  TENNIS: '🎾 Tennis',
};

type SectionConfig = { label: string; q?: string; scope?: string; countries?: string[] };

const SPORT_SECTIONS: Record<Sport, SectionConfig[]> = {
  FOOTBALL: [
    { label: '🌍 International',      q: 'world',       countries: ['World'] },
    { label: '🇪🇺 Coupes européennes', q: 'UEFA',        countries: ['UEFA', 'Europe'] },
    { label: '🇫🇷 France',            q: 'france',      countries: ['France'] },
    { label: '🇩🇪 Allemagne',          q: 'germany',     countries: ['Germany'] },
    { label: '🏴󠁧󠁢󠁥󠁮󠁧󠁿 Angleterre',      q: 'england',     countries: ['England'] },
    { label: '🇪🇸 Espagne',            q: 'spain',       countries: ['Spain'] },
    { label: '🇮🇹 Italie',             q: 'italy',       countries: ['Italy'] },
    { label: '🇵🇹 Portugal',           q: 'portugal',    countries: ['Portugal'] },
    { label: '🇳🇱 Pays-Bas',           q: 'netherlands', countries: ['Netherlands'] },
  ],
  BASKETBALL: [
    { label: '🏀 NBA',          q: 'NBA',    countries: ['USA'] },
    { label: '🇪🇺 Europe',      q: 'europe', countries: ['Europe'] },
    { label: '🌍 International', q: 'world',  countries: ['World'] },
  ],
  TENNIS: [
    { label: '🏆 Grand Chelems',     scope: 'GRAND_SLAM' },
    { label: '🥇 Masters 1000',      scope: 'MASTERS_1000' },
    { label: '🌍 Tous les tournois', q: '' },
  ],
};

const TENNIS_GRAND_SLAM_KEYS = new Set(['1236', '1237', '2155', '2156', '2053', '1379', '1217', '1218']);
const TENNIS_MASTERS_1000_KEYS = new Set(['1903', '1898', '1928', '1255', '1970', '2004', '2003', '2011', '2010', '1531', '2077', '2078', '1533', '1210', '1209', '1667', '1725']);

const COUNTRY_MAP: Record<string, { flag: string; fr: string }> = {
  France:        { flag: '🇫🇷', fr: 'France' },
  Germany:       { flag: '🇩🇪', fr: 'Allemagne' },
  Spain:         { flag: '🇪🇸', fr: 'Espagne' },
  Italy:         { flag: '🇮🇹', fr: 'Italie' },
  England:       { flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', fr: 'Angleterre' },
  Portugal:      { flag: '🇵🇹', fr: 'Portugal' },
  Netherlands:   { flag: '🇳🇱', fr: 'Pays-Bas' },
  Austria:       { flag: '🇦🇹', fr: 'Autriche' },
  Belgium:       { flag: '🇧🇪', fr: 'Belgique' },
  Switzerland:   { flag: '🇨🇭', fr: 'Suisse' },
  Turkey:        { flag: '🇹🇷', fr: 'Turquie' },
  Greece:        { flag: '🇬🇷', fr: 'Grèce' },
  Russia:        { flag: '🇷🇺', fr: 'Russie' },
  Poland:        { flag: '🇵🇱', fr: 'Pologne' },
  Brazil:        { flag: '🇧🇷', fr: 'Brésil' },
  Argentina:     { flag: '🇦🇷', fr: 'Argentine' },
  Mexico:        { flag: '🇲🇽', fr: 'Mexique' },
  USA:           { flag: '🇺🇸', fr: 'États-Unis' },
  Japan:         { flag: '🇯🇵', fr: 'Japon' },
  'South Korea': { flag: '🇰🇷', fr: 'Corée du Sud' },
  Morocco:       { flag: '🇲🇦', fr: 'Maroc' },
  Senegal:       { flag: '🇸🇳', fr: 'Sénégal' },
  Nigeria:       { flag: '🇳🇬', fr: 'Nigeria' },
  World:         { flag: '🌍', fr: 'International' },
  Europe:        { flag: '🇪🇺', fr: 'Europe' },
  UEFA:          { flag: '🇪🇺', fr: 'UEFA' },
  Africa:        { flag: '🌍', fr: 'Afrique' },
  'South America': { flag: '🌎', fr: 'Amérique du Sud' },
  CONMEBOL:      { flag: '🌎', fr: 'CONMEBOL' },
  Asia:          { flag: '🌏', fr: 'Asie' },
};

function countryLabel(country: string | null): string {
  if (!country) return '—';
  const entry = COUNTRY_MAP[country];
  return entry ? `${entry.flag} ${entry.fr}` : country;
}

function formatDate(iso: string | null): string {
  if (!iso) return '?';
  return new Date(iso).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
}

function matchSection(comp: ActiveCompetition, section: SectionConfig, sport: Sport): boolean {
  if (sport === 'TENNIS') {
    if (section.scope === 'GRAND_SLAM') return TENNIS_GRAND_SLAM_KEYS.has(comp.externalId);
    if (section.scope === 'MASTERS_1000') return TENNIS_MASTERS_1000_KEYS.has(comp.externalId);
    if (section.q !== undefined) return true;
    return false;
  }
  if (section.countries) {
    return section.countries.includes(comp.country ?? '');
  }
  return false;
}

function groupBySection(
  competitions: ActiveCompetition[],
  sport: Sport,
): Array<{ config: SectionConfig; items: ActiveCompetition[] }> {
  const result: Array<{ config: SectionConfig; items: ActiveCompetition[] }> = [];
  const matched = new Set<string>();

  for (const section of SPORT_SECTIONS[sport]) {
    const items = competitions.filter(c => !matched.has(c.id) && matchSection(c, section, sport));
    items.forEach(c => matched.add(c.id));
    if (items.length > 0) result.push({ config: section, items });
  }

  const others = competitions.filter(c => !matched.has(c.id));
  if (others.length > 0) result.push({ config: { label: '🔘 Autres' }, items: others });

  return result;
}

function sectionKey(sport: Sport, section: Pick<SectionConfig, 'scope' | 'q'>): string {
  return `${sport}_${section.scope ?? section.q ?? 'autres'}`;
}

function allActiveSectionKeys(sport: Sport): Set<string> {
  const keys = SPORT_SECTIONS[sport].map(s => sectionKey(sport, s));
  return new Set([...keys, `${sport}_autres`]);
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const CompLogo: React.FC<{ logoUrl: string | null; name: string; size?: number }> = ({
  logoUrl, name, size = 36,
}) => {
  const [error, setError] = useState(false);
  const initials = name.split(' ').slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('');
  if (logoUrl && !error) {
    return (
      <Image
        source={{ uri: logoUrl }}
        style={{ width: size, height: size, borderRadius: 4 }}
        resizeMode="contain"
        onError={() => setError(true)}
      />
    );
  }
  return (
    <View style={{ width: size, height: size, borderRadius: 4, backgroundColor: '#334155',
      alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#94A3B8', fontSize: size * 0.33, fontWeight: '700' }}>{initials}</Text>
    </View>
  );
};

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const map: Record<string, { label: string; color: string }> = {
    EN_COURS:     { label: 'En cours',      color: '#22C55E' },
    A_VENIR:      { label: 'À venir',       color: '#F59E0B' },
    TERMINEE:     { label: 'Terminée',      color: '#EF4444' },
    DEJA_AJOUTEE: { label: 'Déjà ajoutée',  color: '#6B7280' },
    INCONNU:      { label: '—',             color: '#334155' },
  };
  const info = map[status] ?? { label: status, color: '#6B7280' };
  return (
    <View style={[styles.badge, { backgroundColor: info.color + '22', borderColor: info.color }]}>
      <Text style={[styles.badgeText, { color: info.color }]}>{info.label}</Text>
    </View>
  );
};

const SearchCard: React.FC<{
  item: SearchResult;
  addingId: string | null;
  onAdd: (item: SearchResult) => void;
}> = ({ item, addingId, onAdd }) => (
  <View style={styles.card}>
    <CompLogo logoUrl={item.logoUrl} name={item.name} />
    <View style={{ flex: 1 }}>
      <Text style={styles.compName}>{item.name}</Text>
      <Text style={styles.compMeta}>{countryLabel(item.country)}</Text>
      {(item.seasonStart || item.seasonEnd) && (
        <Text style={styles.compDates}>
          {formatDate(item.seasonStart)} → {formatDate(item.seasonEnd)}
        </Text>
      )}
      {item.status !== 'INCONNU' && <StatusBadge status={item.status} />}
    </View>
    {item.status !== 'DEJA_AJOUTEE' && (
      addingId === item.externalId ? (
        <ActivityIndicator size="small" color="#22D3EE" />
      ) : (
        <TouchableOpacity onPress={() => onAdd(item)} style={styles.addBtn}>
          <Text style={styles.addBtnText}>+</Text>
        </TouchableOpacity>
      )
    )}
    {item.status === 'DEJA_AJOUTEE' && (
      <View style={styles.checkMark}>
        <Text style={styles.checkMarkText}>✓</Text>
      </View>
    )}
  </View>
);

// ─── Main screen ──────────────────────────────────────────────────────────────

const AdminCompetitionsScreen: React.FC = () => {
  const navigation = useNavigation();
  const [tab, setTab] = useState<Tab>('actives');

  // Actives tab
  const [actives, setActives] = useState<ActiveCompetition[]>([]);
  const [loadingActives, setLoadingActives] = useState(false);
  const [activeSport, setActiveSport] = useState<Sport>('FOOTBALL');
  const [activeExpandedSections, setActiveExpandedSections] = useState<Set<string>>(
    () => allActiveSectionKeys('FOOTBALL'),
  );

  // Ajouter tab — sections
  const [sport, setSport] = useState<Sport>('FOOTBALL');
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [sectionData, setSectionData] = useState<Record<string, SearchResult[]>>({});
  const [sectionLoading, setSectionLoading] = useState<Record<string, boolean>>({});

  // Ajouter tab — free search
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  // Shared
  const [addingId, setAddingId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadActives = useCallback(async () => {
    setLoadingActives(true);
    try {
      setActives(await adminService.listCompetitions());
    } catch {
      Alert.alert('Erreur', 'Impossible de charger les compétitions actives');
    } finally {
      setLoadingActives(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'actives') loadActives();
  }, [tab, loadActives]);

  useEffect(() => {
    setExpandedSections(new Set());
    setSectionData({});
    setSectionLoading({});
    setQuery('');
    setResults([]);
  }, [sport]);

  useEffect(() => {
    setActiveExpandedSections(allActiveSectionKeys(activeSport));
  }, [activeSport]);

  const markAdded = useCallback((externalId: string) => {
    const patch = (list: SearchResult[]) =>
      list.map(r => r.externalId === externalId ? { ...r, status: 'DEJA_AJOUTEE' as const } : r);
    setResults(patch);
    setSectionData(prev => {
      const next: Record<string, SearchResult[]> = {};
      for (const key of Object.keys(prev)) next[key] = patch(prev[key]);
      return next;
    });
  }, []);

  const handleAdd = useCallback((item: SearchResult) => {
    Alert.alert(
      'Ajouter la compétition',
      `Ajouter "${item.name}" (${countryLabel(item.country)}) ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Ajouter',
          onPress: async () => {
            setAddingId(item.externalId);
            try {
              await adminService.addCompetition({
                externalId: item.externalId,
                name: item.name,
                country: item.country ?? undefined,
                sport: item.sport,
                logoUrl: item.logoUrl ?? undefined,
                seasonStart: item.seasonStart ?? undefined,
                seasonEnd: item.seasonEnd ?? undefined,
              });
              Alert.alert('Succès', `"${item.name}" ajoutée — backfill lancé`);
              markAdded(item.externalId);
            } catch {
              Alert.alert('Erreur', "L'ajout a échoué");
            } finally {
              setAddingId(null);
            }
          },
        },
      ],
    );
  }, [markAdded]);

  const handleRemove = useCallback((item: ActiveCompetition) => {
    Alert.alert(
      'Supprimer la compétition',
      `Supprimer "${item.name}" ? Toutes les prédictions associées seront perdues.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            setRemovingId(item.id);
            try {
              await adminService.removeCompetition(item.id);
              setActives(prev => prev.filter(c => c.id !== item.id));
            } catch {
              Alert.alert('Erreur', 'La suppression a échoué');
            } finally {
              setRemovingId(null);
            }
          },
        },
      ],
    );
  }, []);

  const toggleSection = useCallback(async (key: string, q?: string, scope?: string) => {
    const isOpen = expandedSections.has(key);
    setExpandedSections(prev => {
      const next = new Set(prev);
      isOpen ? next.delete(key) : next.add(key);
      return next;
    });

    if (isOpen || sectionData[key] !== undefined || sectionLoading[key]) return;

    setSectionLoading(prev => ({ ...prev, [key]: true }));
    try {
      const data = await adminService.browseSection(sport, q, false, scope);
      setSectionData(prev => ({ ...prev, [key]: data }));
    } catch {
      Alert.alert('Erreur', 'Impossible de charger cette section');
      setSectionData(prev => ({ ...prev, [key]: [] }));
    } finally {
      setSectionLoading(prev => ({ ...prev, [key]: false }));
    }
  }, [expandedSections, sectionData, sectionLoading, sport]);

  const handleSearch = useCallback(async () => {
    if (!query.trim()) return;
    setSearching(true);
    setResults([]);
    try {
      setResults(await adminService.searchCompetitions(sport, query));
    } catch {
      Alert.alert('Erreur', 'La recherche a échoué');
    } finally {
      setSearching(false);
    }
  }, [sport, query]);

  const activeSections = useMemo(
    () => groupBySection(actives.filter(c => c.sport === activeSport), activeSport),
    [actives, activeSport],
  );

  const renderActiveSections = () => {
    if (activeSections.length === 0) {
      return <Text style={styles.empty}>Aucune compétition active</Text>;
    }
    return activeSections.map(({ config, items }) => {
      const key = sectionKey(activeSport, config);
      const isOpen = activeExpandedSections.has(key);
      return (
        <View key={key} style={styles.section}>
          <TouchableOpacity
            style={styles.sectionHeader}
            onPress={() =>
              setActiveExpandedSections(prev => {
                const next = new Set(prev);
                isOpen ? next.delete(key) : next.add(key);
                return next;
              })
            }
            activeOpacity={0.7}
          >
            <Text style={styles.sectionLabel}>{config.label}</Text>
            <Text style={styles.chevron}>{isOpen ? '▲' : '▼'}</Text>
          </TouchableOpacity>
          {isOpen && (
            <View style={styles.sectionBody}>
              {items.map(item => (
                <View key={item.id} style={styles.card}>
                  <CompLogo logoUrl={item.logoUrl} name={item.name} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.compName}>{item.name}</Text>
                    <Text style={styles.compMeta}>
                      {countryLabel(item.country)} · {item.fixtureCount} matchs
                    </Text>
                    {(item.seasonStart || item.seasonEnd) && (
                      <Text style={styles.compDates}>
                        {formatDate(item.seasonStart)} → {formatDate(item.seasonEnd)}
                      </Text>
                    )}
                    <StatusBadge status={item.status} />
                  </View>
                  {removingId === item.id ? (
                    <ActivityIndicator size="small" color="#EF4444" />
                  ) : (
                    <TouchableOpacity onPress={() => handleRemove(item)} style={styles.removeBtn}>
                      <Text style={styles.removeBtnText}>✕</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>
      );
    });
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Compétitions</Text>
          <View style={{ width: 36 }} />
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          {(['actives', 'rechercher'] as Tab[]).map(t => (
            <TouchableOpacity
              key={t}
              style={[styles.tab, tab === t && styles.tabActive]}
              onPress={() => setTab(t)}
            >
              <Text style={[styles.tabLabel, tab === t && styles.tabLabelActive]}>
                {t === 'actives' ? 'Actives' : 'Ajouter'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === 'actives' ? (
          <ScrollView
            contentContainerStyle={{ padding: 16 }}
            refreshControl={<RefreshControl refreshing={loadingActives} onRefresh={loadActives} tintColor="#22D3EE" />}
          >
            <View style={styles.sportRow}>
              {SPORTS.map(s => (
                <TouchableOpacity
                  key={s}
                  style={[styles.sportChip, activeSport === s && styles.sportChipActive]}
                  onPress={() => setActiveSport(s)}
                >
                  <Text style={[styles.sportChipText, activeSport === s && styles.sportChipTextActive]}>
                    {SPORT_LABELS[s]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {loadingActives ? (
              <ActivityIndicator color="#22D3EE" style={{ marginTop: 24 }} />
            ) : renderActiveSections()}
          </ScrollView>
        ) : (
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            <View style={styles.sportRow}>
              {SPORTS.map(s => (
                <TouchableOpacity
                  key={s}
                  style={[styles.sportChip, sport === s && styles.sportChipActive]}
                  onPress={() => setSport(s)}
                >
                  <Text style={[styles.sportChipText, sport === s && styles.sportChipTextActive]}>
                    {SPORT_LABELS[s]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {SPORT_SECTIONS[sport].map(({ label, q, scope }) => {
              const key = sectionKey(sport, { scope, q });
              const isOpen = expandedSections.has(key);
              const items = sectionData[key];
              const isLoading = sectionLoading[key];

              return (
                <View key={key} style={styles.section}>
                  <TouchableOpacity
                    style={styles.sectionHeader}
                    onPress={() => toggleSection(key, q, scope)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.sectionLabel}>{label}</Text>
                    <Text style={styles.chevron}>{isOpen ? '▲' : '▼'}</Text>
                  </TouchableOpacity>

                  {isOpen && (
                    <View style={styles.sectionBody}>
                      {isLoading ? (
                        <ActivityIndicator color="#22D3EE" style={{ marginVertical: 16 }} />
                      ) : items && items.length > 0 ? (
                        items.map(item => (
                          <SearchCard
                            key={item.externalId}
                            item={item}
                            addingId={addingId}
                            onAdd={handleAdd}
                          />
                        ))
                      ) : (
                        <Text style={styles.empty}>Aucune compétition trouvée</Text>
                      )}
                    </View>
                  )}
                </View>
              );
            })}

            {/* Free search */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionLabel}>🔍 Recherche libre</Text>
              </View>
              <View style={[styles.sectionBody, { paddingTop: 8 }]}>
                <View style={styles.searchRow}>
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Nom de compétition ou pays..."
                    placeholderTextColor="#64748B"
                    value={query}
                    onChangeText={setQuery}
                    onSubmitEditing={handleSearch}
                    returnKeyType="search"
                  />
                  <TouchableOpacity style={styles.searchBtn} onPress={handleSearch} disabled={searching}>
                    {searching ? (
                      <ActivityIndicator size="small" color="#0F172A" />
                    ) : (
                      <Text style={styles.searchBtnText}>Chercher</Text>
                    )}
                  </TouchableOpacity>
                </View>
                {results.map(item => (
                  <SearchCard
                    key={item.externalId}
                    item={item}
                    addingId={addingId}
                    onAdd={handleAdd}
                  />
                ))}
              </View>
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container:           { flex: 1, backgroundColor: '#0F172A' },
  header:              { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  backBtn:             { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backArrow:           { color: '#E2E8F0', fontSize: 28, fontWeight: '300' },
  title:               { color: '#E2E8F0', fontSize: 18, fontWeight: '700' },
  tabs:                { flexDirection: 'row', marginHorizontal: 16, backgroundColor: '#1E293B', borderRadius: 10, padding: 4 },
  tab:                 { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  tabActive:           { backgroundColor: '#22D3EE' },
  tabLabel:            { color: '#94A3B8', fontSize: 14, fontWeight: '600' },
  tabLabelActive:      { color: '#0F172A' },
  card:                { backgroundColor: '#1E293B', borderRadius: 12, padding: 12, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
  compName:            { color: '#E2E8F0', fontSize: 14, fontWeight: '600', marginBottom: 2 },
  compMeta:            { color: '#64748B', fontSize: 12 },
  compDates:           { color: '#475569', fontSize: 11, marginTop: 2 },
  badge:               { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, borderWidth: 1, marginTop: 4 },
  badgeText:           { fontSize: 11, fontWeight: '600' },
  removeBtn:           { width: 32, height: 32, borderRadius: 16, backgroundColor: '#EF444422', alignItems: 'center', justifyContent: 'center' },
  removeBtnText:       { color: '#EF4444', fontSize: 14, fontWeight: '700' },
  addBtn:              { width: 32, height: 32, borderRadius: 16, backgroundColor: '#22D3EE22', alignItems: 'center', justifyContent: 'center' },
  addBtnText:          { color: '#22D3EE', fontSize: 20, fontWeight: '700', lineHeight: 24 },
  checkMark:           { width: 32, height: 32, borderRadius: 16, backgroundColor: '#22C55E22', alignItems: 'center', justifyContent: 'center' },
  checkMarkText:       { color: '#22C55E', fontSize: 16, fontWeight: '700' },
  empty:               { color: '#64748B', textAlign: 'center', marginVertical: 16, fontSize: 13 },
  sportRow:            { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  sportChip:           { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#1E293B', borderWidth: 1, borderColor: '#334155' },
  sportChipActive:     { backgroundColor: '#22D3EE22', borderColor: '#22D3EE' },
  sportChipText:       { color: '#94A3B8', fontSize: 13, fontWeight: '600' },
  sportChipTextActive: { color: '#22D3EE' },
  section:             { marginBottom: 4 },
  sectionHeader:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1E293B', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 14, marginBottom: 2 },
  sectionLabel:        { color: '#E2E8F0', fontSize: 15, fontWeight: '600' },
  chevron:             { color: '#64748B', fontSize: 10 },
  sectionBody:         { paddingHorizontal: 2, paddingBottom: 4 },
  searchRow:           { flexDirection: 'row', gap: 8, marginBottom: 12 },
  searchInput:         { flex: 1, backgroundColor: '#1E293B', color: '#E2E8F0', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, borderWidth: 1, borderColor: '#334155' },
  searchBtn:           { backgroundColor: '#22D3EE', borderRadius: 10, paddingHorizontal: 16, justifyContent: 'center' },
  searchBtnText:       { color: '#0F172A', fontWeight: '700', fontSize: 14 },
});

export default AdminCompetitionsScreen;
