import React, { useCallback, useEffect, useState } from 'react'
import { BackHandler, Keyboard, StatusBar, useColorScheme, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthScreen } from './src/features/auth/screens/AuthScreen'
import { WelcomeScreen } from './src/features/auth/screens/WelcomeScreen'
import { HomeScreen } from './src/features/home/screens/HomeScreen'
import { NewPlanScreen } from './src/features/plans/screens/NewPlanScreen'
import { RoutineScreen } from './src/features/routine/screens/RoutineScreen'
import { NotificationsScreen } from './src/features/notifications/screens/NotificationsScreen'
import { ProfileScreen } from './src/features/profile/screens/ProfileScreen'
import { EditProfileScreen } from './src/features/profile/screens/EditProfileScreen'
import { AboutScreen } from './src/features/profile/screens/AboutScreen'
import { SettingsScreen } from './src/features/settings/screens/SettingsScreen'
import { FeedbackScreen } from './src/features/feedback/screens/FeedbackScreen'
import { IntroScreen } from './src/features/onboarding/screens/IntroScreen'
import { QuestionsScreen } from './src/features/onboarding/screens/QuestionsScreen'
import { GuidedPlanScreen } from './src/features/onboarding/screens/GuidedPlanScreen'
import { BottomNavigation } from './src/shared/components/AppUI'
import { TabPager } from './src/shared/components/TabPager'
import { useMotionEnabled } from './src/shared/hooks/useMotionEnabled'
import { colors } from './src/shared/theme/colors'
import type { Appearance } from './src/shared/theme/appTheme'
import { useAppTheme } from './src/shared/theme/useAppTheme'
import { tabOrder, type Plan, type Profile, type Route, type Tab } from './src/shared/models/app'
import { deviceApps } from './src/shared/services/deviceApps'
import type { QuestionAnswer } from './src/shared/models/questionnaire'

type Screen = 'welcome' | 'login' | 'register' | 'app'
export default function App() {
  const [screen, setScreen] = useState<Screen>('welcome')
  const [routes, setRoutes] = useState<Route[]>(['home'])
  const [appearance, setAppearance] = useState<Appearance>('light')
  const system = useColorScheme()
  const colorScheme = appearance === 'system' ? system === 'dark' ? 'dark' : 'light' : appearance
  const motionEnabled = useMotionEnabled()
  const theme = useAppTheme(colorScheme, motionEnabled)
  const [plans, setPlans] = useState<Plan[]>([])
  const [profile, setProfile] = useState<Profile>({ name: 'Yassine', email: 'yassine@voorbeeld.com' })
  const [notifications, setNotifications] = useState(true)
  const [read, setRead] = useState<string[]>([])
  const [selectedApps, setSelectedApps] = useState<string[]>(() => deviceApps ? [] : ['Instagram', 'TikTok', 'YouTube'])
  const [answers, setAnswers] = useState<QuestionAnswer[]>([])
  const [routineQuestionsOpen, setRoutineQuestionsOpen] = useState(false)
  const [questionnaireCompleted, setQuestionnaireCompleted] = useState(false)
  const [guidedPlanFinished, setGuidedPlanFinished] = useState(false)
  const [startedAt] = useState(() => Date.now())
  const [message, setMessage] = useState('')
  const route = routes[routes.length - 1]
  const selectedTab = tabOrder.find(tab => tab === route)
  const activeTab = routes.reduce<Tab>((active, current) => tabOrder.find(tab => tab === current) ?? active, 'home')
  const navigate = (next: Route) => {
    setMessage('')
    setRoutes(current => [...current, next])
  }
  const selectTab = (tab: Tab) => {
    Keyboard.dismiss()
    setMessage('')
    setRoutes([tab])
  }
  const back = useCallback(() => {
    if (screen !== 'app') { setScreen('welcome'); return }
    if (routes.length > 1) setRoutes(current => current.slice(0, -1))
    else if (route === 'routine' && routineQuestionsOpen) setRoutineQuestionsOpen(false)
    else if (route !== 'home') setRoutes(['home'])
    else setScreen('welcome')
  }, [screen, routes.length, route, routineQuestionsOpen])
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'welcome') return false
      back()
      return true
    })
    return () => listener.remove()
  }, [screen, back])

  const completeQuestionnaire = (value: QuestionAnswer[]) => {
    setAnswers(value)
    setQuestionnaireCompleted(true)
    setRoutineQuestionsOpen(false)
  }
  const finishGuidedPlan = () => {
    setGuidedPlanFinished(true)
    selectTab('routine')
  }

  let content: React.ReactNode
  if (screen === 'welcome') content = <WelcomeScreen theme={colors.light} onRegister={() => setScreen('register')} onLogin={() => setScreen('login')} onGuest={() => { selectTab('home'); setScreen('app') }}/>
  else if (screen === 'login' || screen === 'register') content = <AuthScreen key={screen} mode={screen} theme={colors.light} onBack={back} onSwitch={() => setScreen(screen === 'login' ? 'register' : 'login')}/>
  else if (selectedTab) {
    let routine: React.ReactNode
    if (guidedPlanFinished) routine = <RoutineScreen theme={theme} plans={plans} startedAt={startedAt} onNewPlan={() => navigate('newPlan')}/>
    else if (questionnaireCompleted) routine = <GuidedPlanScreen theme={theme} onFinish={finishGuidedPlan}/>
    else if (routineQuestionsOpen) routine = <QuestionsScreen theme={theme} answers={answers} onAnswersChange={setAnswers} onBack={() => setRoutineQuestionsOpen(false)} onComplete={completeQuestionnaire}/>
    else routine = <IntroScreen theme={theme} onBack={() => selectTab('home')} onLater={() => selectTab('home')} onNext={() => setRoutineQuestionsOpen(true)}/>

    content = <TabPager
      selected={selectedTab}
      onSelect={selectTab}
      motionEnabled={motionEnabled}
      theme={theme}
      pages={{
        home: <HomeScreen theme={theme} plans={plans} message={message} onBack={back} onNewPlan={() => navigate('newPlan')} onRemovePlan={id => setPlans(current => current.filter(plan => plan.id !== id))}/>,
        routine,
        notifications: <NotificationsScreen theme={theme} enabled={notifications} read={read} onRead={setRead}/>,
        profile: <ProfileScreen theme={theme} profile={profile} onNavigate={navigate}/>,
      }}
    />
  } else switch (route) {
    case 'newPlan': content = <NewPlanScreen theme={theme} initialApps={selectedApps} onBack={back} onSave={draft => { const now = Date.now(); setPlans(current => [...current, { ...draft, id: `${now}-${current.length}`, createdAt: now }]); selectTab('home') }}/>; break
    case 'settings': content = <SettingsScreen theme={theme} appearance={appearance} colorScheme={colorScheme} onAppearance={setAppearance} notifications={notifications} onNotifications={setNotifications} selectedApps={selectedApps} onApps={setSelectedApps} onBack={back} onExit={() => { selectTab('home'); setScreen('welcome') }}/>; break
    case 'editProfile': content = <EditProfileScreen theme={theme} profile={profile} onBack={back} onSave={value => { setProfile(value); back() }}/>; break
    case 'about': content = <AboutScreen theme={theme} onBack={back}/>; break
    case 'feedback': content = <FeedbackScreen theme={theme} onBack={back}/>; break
    case 'intro': content = <IntroScreen theme={theme} onBack={back} onLater={() => selectTab('home')} onNext={() => navigate('questions')}/>; break
    case 'questions': content = <QuestionsScreen theme={theme} answers={answers} onAnswersChange={setAnswers} onBack={back} onComplete={value => { completeQuestionnaire(value); setRoutes([activeTab, 'guidedPlan']) }}/>; break
    case 'guidedPlan': content = <GuidedPlanScreen theme={theme} onFinish={finishGuidedPlan}/>; break
  }
  return <SafeAreaProvider>{screen === 'app' ? <View style={{ flex: 1, backgroundColor: theme.surface }}>
    <StatusBar barStyle={theme.dark ? 'light-content' : 'dark-content'}/>
    <View style={{ flex: 1 }}>{content}</View>
    <BottomNavigation theme={theme} selected={activeTab} onSelect={selectTab}/>
  </View> : content}</SafeAreaProvider>
}
