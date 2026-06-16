import React, { useEffect, useState } from 'react';
import { Alert, View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { apiService } from '../services/api.service';
import { predictionsService } from '../services/predictions.service';
import { eventsService } from '../services/events.service';
import type { CompetitionPlayer } from '../services/events.service';
import { ScreenShell } from '../components/organisms/ScreenShell';
import PredictionFormFactory, { ScoringRule } from '../components/predictions/PredictionFormFactory';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

// ── Confirmed state ───────────────────────────────────────────────────────────

const PredictionConfirmedState: React.FC<{
  prediction: Record<string, any>;
  sportSlug: string;
  homeTeam: string;
  awayTeam: string;
  isUpdate: boolean;
  onEdit: () => void;
  onBack: () => void;
}> = ({ prediction, sportSlug, homeTeam, awayTeam, isUpdate, onEdit, onBack }) => {
  const isTennis = sportSlug === 'tennis';

  const scoreLine = isTennis
    ? `Vainqueur : ${prediction.winner === 'home' ? homeTeam : awayTeam}`
    : `Score : ${prediction.homeScore} – ${prediction.awayScore}`;

  return (
    <ScrollView contentContainerStyle={cs.scroll}>
      <View style={cs.iconWrap}>
        <Text style={cs.icon}>✅</Text>
      </View>
      <Text style={cs.title}>{isUpdate ? 'Prono mis à jour !' : 'Prono enregistré !'}</Text>
      <Text style={cs.subtitle}>Ton pronostic a bien été enregistré.</Text>

      <View style={cs.recapCard}>
        <Text style={cs.recapLabel}>📋 Ton pronostic</Text>
        <Text style={cs.recapScore}>{scoreLine}</Text>
        {isTennis && prediction.sets && (
          <Text style={cs.recapDetail}>
            Sets : {(prediction.sets as any[]).map((s: any) => `${s.home}–${s.away}`).join('  ')}
          </Text>
        )}
        {!isTennis && prediction.bonus_predictions && (
          <Text style={cs.recapDetail}>+ prédictions bonus incluses</Text>
        )}
        {!isTennis && prediction.quarters && (
          <Text style={cs.recapDetail}>+ scores par quart inclus</Text>
        )}
      </View>

      <TouchableOpacity style={cs.editBtn} onPress={onEdit} activeOpacity={0.8}>
        <Text style={cs.editBtnText}>✏️ Modifier mon prono</Text>
      </TouchableOpacity>
      <TouchableOpacity style={cs.backBtn} onPress={onBack} activeOpacity={0.8}>
        <Text style={cs.backBtnText}>← Retour</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

// ── Closed state ──────────────────────────────────────────────────────────────

const PredictionClosedState: React.FC<{
  startsAt: string;
  existingPrediction?: Record<string, any>;
  sportSlug: string;
  homeTeam: string;
  awayTeam: string;
  onBack: () => void;
}> = ({ startsAt, existingPrediction, sportSlug, homeTeam, awayTeam, onBack }) => {
  const isTennis = sportSlug === 'tennis';
  const startTime = new Date(startsAt).toLocaleString('fr-FR', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });

  const scoreLine = existingPrediction
    ? isTennis
      ? `Vainqueur : ${existingPrediction.winner === 'home' ? homeTeam : awayTeam}`
      : `Score : ${existingPrediction.homeScore} – ${existingPrediction.awayScore}`
    : null;

  return (
    <ScrollView contentContainerStyle={cs.scroll}>
      <View style={cs.iconWrap}>
        <Text style={cs.icon}>🔒</Text>
      </View>
      <Text style={cs.title}>Pronostics fermés</Text>
      <Text style={cs.subtitle}>Le match a commencé le {startTime}</Text>

      {scoreLine && (
        <View style={[cs.recapCard, cs.recapCardGray]}>
          <Text style={cs.recapLabel}>📋 Ton pronostic</Text>
          <Text style={cs.recapScore}>{scoreLine}</Text>
        </View>
      )}

      {!scoreLine && (
        <View style={[cs.recapCard, cs.recapCardGray]}>
          <Text style={cs.recapDetail}>Tu n'avais pas soumis de pronostic pour ce match.</Text>
        </View>
      )}

      <TouchableOpacity style={cs.backBtn} onPress={onBack} activeOpacity={0.8}>
        <Text style={cs.backBtnText}>← Retour</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const cs = StyleSheet.create({
  scroll:        { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl * 2, alignItems: 'center' },
  iconWrap:      { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.s3, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, marginTop: spacing.xl },
  icon:          { fontSize: 36 },
  title:         { fontSize: 22, fontWeight: '900', color: colors.t1, textAlign: 'center' },
  subtitle:      { ...typography.body, color: colors.t2, textAlign: 'center' },
  recapCard:     { width: '100%', backgroundColor: colors.s3, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.greenBorder, alignItems: 'center' },
  recapCardGray: { borderColor: colors.border },
  recapLabel:    { ...typography.label, color: colors.cyan, textTransform: 'uppercase', letterSpacing: 1, fontSize: 12, fontWeight: '800' },
  recapScore:    { fontSize: 20, fontWeight: '900', color: colors.t1, textAlign: 'center' },
  recapDetail:   { ...typography.caption, color: colors.t2, textAlign: 'center' },
  editBtn:       { width: '100%', backgroundColor: colors.s3, borderRadius: radius.lg, paddingVertical: 16, alignItems: 'center', borderWidth: 1, borderColor: colors.cyan },
  editBtnText:   { fontSize: 15, fontWeight: '700', color: colors.cyan },
  backBtn:       { width: '100%', backgroundColor: colors.cyan, borderRadius: radius.lg, paddingVertical: 16, alignItems: 'center' },
  backBtnText:   { fontSize: 15, fontWeight: '700', color: colors.bg },
});

// ── Screen ────────────────────────────────────────────────────────────────────

const PredictionFormScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<any>();
  const { eventId, sportSlug, homeTeam, awayTeam, startsAt, competitionId } = route.params;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [baseRules, setBaseRules] = useState<ScoringRule[]>([]);
  const [buteursEnabled, setButeursEnabled] = useState(false);
  const [initialValues, setInitialValues] = useState<Record<string, any> | undefined>();
  const [isUpdate, setIsUpdate] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [confirmedPrediction, setConfirmedPrediction] = useState<Record<string, any> | null>(null);
  const [players, setPlayers] = useState<CompetitionPlayer[]>([]);

  const isClosed = new Date(startsAt) <= new Date();

  useEffect(() => {
    const load = async () => {
      try {
        const [rulesRes, settingsRes, myPredictions] = await Promise.all([
          apiService.get<{ category: string; rules: ScoringRule[] }[]>(
            `/api/scoring/rules?sport=${sportSlug}`,
          ).catch(() => [] as { category: string; rules: ScoringRule[] }[]),
          apiService.get<{ key: string; value: unknown }[]>('/api/scoring/settings').catch(() => []),
          predictionsService.getMyPredictions({ eventId }).catch(() => []),
        ]);

        const allRules: ScoringRule[] = rulesRes.flatMap((g) =>
          g.rules.map((r) => ({ ...r, category: g.category })),
        );
        setBaseRules(allRules);

        const buteursSetting = (settingsRes as { key: string; value: unknown }[]).find(
          (s) => s.key === 'features.buteurs_enabled',
        );
        setButeursEnabled(Boolean(buteursSetting?.value));

        if (myPredictions.length > 0) {
          setInitialValues(myPredictions[0].prediction);
          setIsUpdate(true);
        }

        if (competitionId) {
          eventsService.getCompetitionPlayers(competitionId).then(setPlayers).catch(() => {});
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [eventId, sportSlug, competitionId]);

  const handleSubmit = async (prediction: Record<string, any>) => {
    setSubmitting(true);
    try {
      await predictionsService.createPrediction(eventId, prediction as any);
      setConfirmedPrediction(prediction);
      setConfirmed(true);
    } catch (error: any) {
      Alert.alert('Erreur', error?.message ?? 'Impossible de soumettre le pronostic');
    } finally {
      setSubmitting(false);
    }
  };

  const screenTitle = confirmed
    ? 'Prono enregistré'
    : isClosed
    ? 'Pronostics fermés'
    : isUpdate ? 'Modifier mon prono' : 'Mon pronostic';

  return (
    <ScreenShell
      title={screenTitle}
      onBack={() => navigation.goBack()}
      scrollable={false}
      noPadding
      loading={loading}
    >
      {confirmed && confirmedPrediction ? (
        <PredictionConfirmedState
          prediction={confirmedPrediction}
          sportSlug={sportSlug}
          homeTeam={homeTeam}
          awayTeam={awayTeam}
          isUpdate={isUpdate}
          onEdit={() => setConfirmed(false)}
          onBack={() => navigation.goBack()}
        />
      ) : isClosed ? (
        <PredictionClosedState
          startsAt={startsAt}
          existingPrediction={initialValues}
          sportSlug={sportSlug}
          homeTeam={homeTeam}
          awayTeam={awayTeam}
          onBack={() => navigation.goBack()}
        />
      ) : (
        <PredictionFormFactory
          sportSlug={sportSlug}
          homeTeam={homeTeam}
          awayTeam={awayTeam}
          startsAt={startsAt}
          baseRules={baseRules}
          buteursEnabled={buteursEnabled}
          onSubmit={handleSubmit}
          initialValues={initialValues}
          submitting={submitting}
          players={players}
        />
      )}
    </ScreenShell>
  );
};

export default PredictionFormScreen;
