import React, { useEffect } from 'react';
import { AppState } from 'react-native';
import { AppStatus, AppStateEvent } from '../types/app-state';
import { NavigationContainer } from '@react-navigation/native';
import { navigationRef } from '../utils/navigationRef';
import { AvatarProvider } from '../contexts/AvatarContext';
import { presenceService } from '../services/presence.service';
import { liveService } from '../services/live.service';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SplashScreen from '../screens/SplashScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import AuthScreen from '../screens/AuthScreen';
import AuthChoiceScreen from '../screens/AuthChoiceScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import SportEventsScreen from '../screens/SportEventsScreen';
import EventDetailScreen from '../screens/EventDetailScreen';
import PredictionFormScreen from '../screens/PredictionFormScreen';
import MyLeaguesScreen from '../screens/MyLeaguesScreen';
import CreateLeagueScreen from '../screens/CreateLeagueScreen';
import JoinLeagueScreen from '../screens/JoinLeagueScreen';
import LeagueDetailScreen from '../screens/LeagueDetailScreen';
import LeaderboardScreen from '../screens/LeaderboardScreen';
import ResultsScreen from '../screens/ResultsScreen';
import LeagueMatchdayScreen from '../screens/LeagueMatchdayScreen';
import AdminCompetitionsScreen from '../screens/AdminCompetitionsScreen';
import AdminDashboardScreen from '../screens/AdminDashboardScreen';
import AdminUsersScreen from '../screens/AdminUsersScreen';
import AdminUserDetailScreen from '../screens/AdminUserDetailScreen';
import LeagueRulesScreen from '../screens/LeagueRulesScreen';
import AdminScoringScreen from '../screens/AdminScoringScreen';
import AdminRuleDetailScreen from '../screens/AdminRuleDetailScreen';
import AdminGlobalParamsScreen from '../screens/AdminGlobalParamsScreen';
import MyPredictionsScreen from '../screens/MyPredictionsScreen';
import ScoringBreakdownScreen from '../screens/ScoringBreakdownScreen';
import BadgesScreen from '../screens/BadgesScreen';
import AdminBadgesScreen from '../screens/AdminBadgesScreen';
import AdminBadgeEditScreen from '../screens/AdminBadgeEditScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import type { AdminBadge, AdminScoringRule } from '../services/admin.service';
import type { PredictionListItem } from '../types/prediction.types';

// Suppress react-native-screens warning with RN 0.79.x
const originalWarn = console.warn;
console.warn = (...args) => {
  if (args[0]?.toString().includes('RNSScreenContentWrapper')) {
    return;
  }
  originalWarn(...args);
};


type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Dashboard: undefined;
  Profile: undefined;
  EditProfile: undefined;
  Auth: undefined;
  AuthChoice: undefined;
  Login: undefined;
  Register: undefined;
  SportEvents: { sportId: string; sportName: string; sportIcon: string };
  EventDetail: { eventId: string };
  PredictionForm: { eventId: string; sportSlug: string; homeTeam: string; awayTeam: string; startsAt: string };
  MyLeagues: undefined;
  CreateLeague: undefined;
  JoinLeague: undefined;
  LeagueDetail: { leagueId: string };
  Leaderboard: undefined;
  Results: undefined;
  LeagueMatchday: { leagueId: string; leagueName: string };
  AdminDashboard: undefined;
  AdminCompetitions: undefined;
  AdminUsers: undefined;
  AdminUserDetail: { userId: string };
  LeagueRules: { leagueId: string; leagueName: string; isAdmin: boolean; scoringPreset?: string };
  AdminScoring: undefined;
  AdminRuleDetail: { rule: AdminScoringRule };
  AdminGlobalParams: undefined;
  AdminBadges: undefined;
  AdminBadgeEdit: { mode: 'create' } | { mode: 'edit'; badge: AdminBadge };
  MyPredictions: undefined;
  ScoringBreakdown: { item: PredictionListItem };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export const App = () => {
  useEffect(() => {
    liveService.connect();
    presenceService.wake();
    const sub = AppState.addEventListener(AppStateEvent.Change, (state) => {
      if (state === AppStatus.Active) presenceService.wake();
      if (state === AppStatus.Background || state === AppStatus.Inactive) presenceService.sleep();
    });
    const hb = setInterval(() => presenceService.wake(), 30_000);
    return () => {
      sub.remove();
      clearInterval(hb);
      presenceService.sleep();
      liveService.disconnect();
    };
  }, []);

  return (
    <AvatarProvider>
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        id="root-stack"
        initialRouteName="Splash"
        screenOptions={{
          headerShown: false,
          animation: 'fade',
        }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="Dashboard" component={HomeScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} />
        <Stack.Screen name="Auth" component={AuthScreen} />
        <Stack.Screen name="AuthChoice" component={AuthChoiceScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="SportEvents" component={SportEventsScreen} />
        <Stack.Screen name="EventDetail" component={EventDetailScreen} />
        <Stack.Screen name="PredictionForm" component={PredictionFormScreen} />
        <Stack.Screen name="MyLeagues" component={MyLeaguesScreen} />
        <Stack.Screen name="CreateLeague" component={CreateLeagueScreen} />
        <Stack.Screen name="JoinLeague" component={JoinLeagueScreen} />
        <Stack.Screen name="LeagueDetail" component={LeagueDetailScreen} />
        <Stack.Screen name="Leaderboard" component={LeaderboardScreen} />
        <Stack.Screen name="Results" component={ResultsScreen} />
        <Stack.Screen name="LeagueMatchday" component={LeagueMatchdayScreen} />
        <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
        <Stack.Screen name="AdminCompetitions" component={AdminCompetitionsScreen} />
        <Stack.Screen name="AdminUsers" component={AdminUsersScreen} />
        <Stack.Screen name="AdminUserDetail" component={AdminUserDetailScreen} />
        <Stack.Screen name="LeagueRules" component={LeagueRulesScreen} />
        <Stack.Screen name="AdminScoring" component={AdminScoringScreen} />
        <Stack.Screen name="AdminRuleDetail" component={AdminRuleDetailScreen} />
        <Stack.Screen name="AdminGlobalParams" component={AdminGlobalParamsScreen} />
        <Stack.Screen name="MyPredictions" component={MyPredictionsScreen} />
        <Stack.Screen name="ScoringBreakdown" component={ScoringBreakdownScreen} />
        <Stack.Screen name="Badges" component={BadgesScreen} />
        <Stack.Screen name="AdminBadges" component={AdminBadgesScreen} />
        <Stack.Screen name="AdminBadgeEdit" component={AdminBadgeEditScreen} />
      </Stack.Navigator>
    </NavigationContainer>
    </AvatarProvider>
  );
};

export default App;
