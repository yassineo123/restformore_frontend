import React, { useCallback, useEffect, useRef, useState } from 'react'
import { BackHandler, Keyboard, Linking, StatusBar, useColorScheme, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import * as NativeSplashScreen from 'expo-splash-screen'
import { AuthScreen } from './src/features/auth/screens/AuthScreen'
import { EmailConfirmationScreen } from './src/features/auth/screens/EmailConfirmationScreen'
import { SplashScreen } from './src/features/auth/screens/SplashScreen'
import { WelcomeScreen } from './src/features/auth/screens/WelcomeScreen'
import { HomeScreen } from './src/features/home/screens/HomeScreen'
import { NewPlanScreen } from './src/features/plans/screens/NewPlanScreen'
import { RoutineScreen } from './src/features/routine/screens/RoutineScreen'
import { notificationCount, NotificationsScreen } from './src/features/notifications/screens/NotificationsScreen'
import { ProfileScreen } from './src/features/profile/screens/ProfileScreen'
import { EditProfileScreen } from './src/features/profile/screens/EditProfileScreen'
import { AboutScreen } from './src/features/profile/screens/AboutScreen'
import { SettingsScreen } from './src/features/settings/screens/SettingsScreen'
import { FeedbackScreen } from './src/features/feedback/screens/FeedbackScreen'
import { IntroScreen } from './src/features/onboarding/screens/IntroScreen'
import { QuestionsScreen } from './src/features/onboarding/screens/QuestionsScreen'
import { GuidedPlanScreen } from './src/features/onboarding/screens/GuidedPlanScreen'
import { AppTourOverlay } from './src/features/onboarding/components/AppTourOverlay'
import { appTourSteps, getAppTourAccount, type AppTourProgress, type TourTargets } from './src/features/onboarding/models/appTour'
import { readAppTourProgress, saveAppTourProgress } from './src/features/onboarding/services/appTour'
import { BottomNavigation } from './src/shared/components/AppUI'
import { TabPager } from './src/shared/components/TabPager'
import { useMotionEnabled } from './src/shared/hooks/useMotionEnabled'
import { colors } from './src/shared/theme/colors'
import type { Appearance } from './src/shared/theme/appTheme'
import { useAppTheme } from './src/shared/theme/useAppTheme'
import { tabOrder, type Plan, type PlanDraft, type Profile, type Route, type Tab } from './src/shared/models/app'
import { deviceApps } from './src/shared/services/deviceApps'
import type { QuestionAnswer } from './src/shared/models/questionnaire'
import { authenticate, exchangeAuthCode, getCurrentSession, signOut, type AuthSession } from './src/features/auth/services/auth'
import { createPlan, deletePlan, getPlans, updatePlan } from './src/features/plans/services/plans'

type Screen = 'welcome' | 'login' | 'register' | 'emailConfirmation' | 'app'
type TourState = { account: string | null; loaded: boolean; progress: AppTourProgress | null; sessionOnly: boolean }

void NativeSplashScreen.preventAutoHideAsync().catch(() => {})
const hideNativeSplash = () => { void NativeSplashScreen.hideAsync().catch(() => {}) }

export default function App() {
  const [screen, setScreen] = useState<Screen>('welcome')
  const [isInitializing, setIsInitializing] = useState(true)
  const [confirmationEmail, setConfirmationEmail] = useState('')
  const [routes, setRoutes] = useState<Route[]>(['home'])
  const [appearance, setAppearance] = useState<Appearance>('light')
  const system = useColorScheme()
  const colorScheme = appearance === 'system' ? system === 'dark' ? 'dark' : 'light' : appearance
  const motionEnabled = useMotionEnabled()
  const theme = useAppTheme(colorScheme, motionEnabled)
  const [plans, setPlans] = useState<Plan[]>([])
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null)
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
  const [session, setSession] = useState<AuthSession | null>(null)
  const [loadedPlansFor, setLoadedPlansFor] = useState<AuthSession | null>(null)
  const tourAccount = getAppTourAccount(session?.user)
  const [tour, setTour] = useState<TourState>({ account: null, loaded: true, progress: null, sessionOnly: false })
  const [tourTargets, setTourTargets] = useState<TourTargets>({})
  const tourControl = useRef({ account: tourAccount, mounted: true })
  tourControl.current.account = tourAccount
  const tourReady = tour.account === tourAccount && tour.loaded
  const tourProgress = tour.account === tourAccount ? tour.progress : null
  const isLoading = isInitializing || (session !== null && (loadedPlansFor !== session || !tourReady))
  const tourActive = !isLoading && screen === 'app' && tourProgress?.status === 'inProgress'
  const tourStep = tourActive ? appTourSteps[tourProgress.step] : undefined
  const route = routes[routes.length - 1]
  const selectedTab = tourStep?.tab ?? tabOrder.find(tab => tab === route)
  const activeTab = tourStep?.tab ?? routes.reduce<Tab>((active, current) => tabOrder.find(tab => tab === current) ?? active, 'home')
  const updateTour = (progress: AppTourProgress) => {
    setTour(current => ({ ...current, account: tourAccount, loaded: true, progress }))
    if (!tourAccount) return
    void saveAppTourProgress(tourAccount, progress).catch(() => {
      if (tourControl.current.mounted && tourControl.current.account === tourAccount) setTour(current => ({ ...current, sessionOnly: true }))
    })
  }
  const navigate = (next: Route) => {
    setMessage('')
    setRoutes(current => [...current, next])
  }
  const openNewPlan = () => {
    setEditingPlanId(null)
    navigate('newPlan')
  }
  const openPlanEditor = (plan: Plan) => {
    setEditingPlanId(plan.id)
    navigate('editPlan')
  }
  const selectTab = (tab: Tab) => {
    Keyboard.dismiss()
    setMessage('')
    setRoutes([tab])
  }
  const setTourStep = (step: number) => {
    Keyboard.dismiss()
    setRoutes(['home'])
    updateTour({ version: 2, status: 'inProgress', step })
  }
  const finishTour = (status: 'completed' | 'skipped') => {
    updateTour({ version: 2, status, step: tourProgress?.step ?? 0 })
    selectTab('home')
  }
  const back = useCallback(() => {
    if (tourActive && tourProgress) {
      if (tourProgress.step > 0) setTourStep(tourProgress.step - 1)
      else finishTour('skipped')
      return
    }
    if (screen !== 'app') { setScreen('welcome'); return }
    if (routes.length > 1) setRoutes(current => current.slice(0, -1))
    else if (route === 'routine' && routineQuestionsOpen) setRoutineQuestionsOpen(false)
    else if (route !== 'home') setRoutes(['home'])
    else setScreen('welcome')
  }, [screen, routes.length, route, routineQuestionsOpen, tourActive, tourProgress])
  useEffect(() => {
    tourControl.current.mounted = true
    return () => { tourControl.current.mounted = false }
  }, [])
  useEffect(() => {
    let cancelled = false
    setTour({ account: tourAccount, loaded: !tourAccount, progress: null, sessionOnly: false })
    if (!tourAccount) return
    const firstStep: AppTourProgress = { version: 2, status: 'inProgress', step: 0 }
    void readAppTourProgress(tourAccount).then(progress => {
      if (cancelled) return
      setTour({ account: tourAccount, loaded: true, progress: progress ?? firstStep, sessionOnly: false })
      if (!progress) void saveAppTourProgress(tourAccount, firstStep).catch(() => {
        if (!cancelled) setTour(current => ({ ...current, sessionOnly: true }))
      })
    }).catch(() => {
      if (!cancelled) setTour({ account: tourAccount, loaded: true, progress: firstStep, sessionOnly: true })
    })
    return () => { cancelled = true }
  }, [tourAccount])
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isLoading) return true
      if (screen === 'welcome') return false
      back()
      return true
    })
    return () => listener.remove()
  }, [screen, back, isLoading])

  useEffect(() => {
    let mounted = true
    const initialize = async () => {
      try {
        const url = await Linking.getInitialURL()
        if (url) await exchangeAuthCode(url)
        const current = await getCurrentSession()
        if (!mounted || !current) return
        setSession(current)
        setScreen('app')
        setRoutes(['home'])
      } catch {
        // Zonder herstelbare sessie blijft aanmelden via het welkomstscherm mogelijk.
      } finally {
        if (mounted) setIsInitializing(false)
      }
    }
    void initialize()
    return () => { mounted = false }
  }, [])

  useEffect(() => {
    if (!session) { setPlans([]); return }
    let mounted = true
    void getPlans().then(value => {
      if (mounted) setPlans(value)
    }).catch(() => {
      if (mounted) setMessage('De plannen konden niet worden geladen.')
    }).finally(() => {
      if (mounted) setLoadedPlansFor(session)
    })
    return () => { mounted = false }
  }, [session])

  useEffect(() => {
    const handleUrl = ({ url }: { url: string }) => {
      void exchangeAuthCode(url).then(handled => {
        if (!handled) return
        return getCurrentSession().then(current => {
          if (!current) return
          setSession(current)
          setScreen('app')
          setRoutes(['home'])
        })
      }).catch(() => {
        setMessage('De e-mailbevestiging kon niet worden verwerkt. Open de link opnieuw.')
      })
    }
    const subscription = Linking.addEventListener('url', handleUrl)
    return () => subscription.remove()
  }, [])

  useEffect(() => {
    if (!session) return
    const email = session.user.email ?? ''
    const name = session.user.name?.trim() || email.split('@')[0] || 'Gebruiker'
    setProfile({ name, email })
  }, [session])

  const handleAuthenticate = async (credentials: { mode: 'login' | 'register'; email: string; password: string }) => {
    const result = await authenticate(credentials)
    if (result.ok && result.confirmationRequired) {
      setConfirmationEmail(credentials.email.trim())
      setScreen('emailConfirmation')
    } else if (result.ok && result.authenticated) {
      setSession(result.session ?? { user: { email: credentials.email.trim() } })
      setScreen('app')
      setRoutes(['home'])
    }
    return result
  }

  const handleSignOut = async () => {
    await signOut()
    setSession(null)
    setPlans([])
    setAnswers([])
    setQuestionnaireCompleted(false)
    setGuidedPlanFinished(false)
    setScreen('welcome')
    setRoutes(['home'])
  }

  const savePlan = async (draft: PlanDraft) => {
    try {
      if (!session) {
        if (editingPlanId) {
          setPlans(current => current.map(plan => plan.id === editingPlanId ? { ...plan, ...draft } : plan))
        } else {
          const now = Date.now()
          setPlans(current => [...current, { ...draft, id: `${now}-${current.length}`, createdAt: now }])
        }
      } else if (editingPlanId) {
        const saved = await updatePlan(editingPlanId, draft)
        setPlans(current => current.map(plan => plan.id === editingPlanId ? saved : plan))
      } else {
        const saved = await createPlan(draft)
        setPlans(current => [...current, saved])
      }
      setEditingPlanId(null)
      selectTab('home')
    } catch {
      setMessage('Het plan kon niet worden opgeslagen. Probeer het opnieuw.')
    }
  }

  const removePlan = async (id: string) => {
    try {
      if (session) await deletePlan(id)
      setPlans(current => current.filter(plan => plan.id !== id))
    } catch {
      setMessage('Het plan kon niet worden verwijderd. Probeer het opnieuw.')
    }
  }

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
  if (isLoading) content = <SplashScreen/>
  else if (screen === 'welcome') content = <WelcomeScreen theme={colors.light} onRegister={() => setScreen('register')} onLogin={() => setScreen('login')} onGuest={() => { setSession(null); selectTab('home'); setScreen('app') }}/>
  else if (screen === 'emailConfirmation') content = <EmailConfirmationScreen theme={colors.light} email={confirmationEmail} onLogin={() => setScreen('login')} onBack={() => setScreen('welcome')}/>
  else if (screen === 'login' || screen === 'register') content = <AuthScreen key={screen} mode={screen} theme={colors.light} onBack={back} onSwitch={() => setScreen(screen === 'login' ? 'register' : 'login')} onAuthenticate={handleAuthenticate}/>
  else if (selectedTab) {
    let routine: React.ReactNode
    if (guidedPlanFinished) routine = <RoutineScreen theme={theme} plans={plans} startedAt={startedAt} onEditPlan={openPlanEditor} onNewPlan={openNewPlan}/>
    else if (questionnaireCompleted) routine = <GuidedPlanScreen theme={theme} onFinish={finishGuidedPlan}/>
    else if (routineQuestionsOpen) routine = <QuestionsScreen theme={theme} answers={answers} onAnswersChange={setAnswers} onBack={() => setRoutineQuestionsOpen(false)} onComplete={completeQuestionnaire}/>
    else routine = <IntroScreen theme={theme} onLater={() => selectTab('home')} onNext={() => setRoutineQuestionsOpen(true)}/>

    content = <TabPager
      selected={selectedTab}
      onSelect={selectTab}
      motionEnabled={tourActive ? false : motionEnabled}
      theme={theme}
      pages={{
        home: <HomeScreen theme={theme} plans={plans} message={message} onEditPlan={openPlanEditor} onNewPlan={openNewPlan} onRemovePlan={id => { void removePlan(id) }}/>,
        routine,
        notifications: <NotificationsScreen theme={theme} enabled={notifications} read={read} onRead={setRead}/>,
        profile: <ProfileScreen theme={theme} profile={profile} onNavigate={navigate} onSignOut={() => { void handleSignOut() }}/>,
      }}
    />
  } else switch (route) {
    case 'newPlan': content = <NewPlanScreen theme={theme} initialApps={selectedApps} onBack={back} onSave={draft => { void savePlan(draft) }}/>; break
    case 'editPlan': {
      const editingPlan = plans.find(plan => plan.id === editingPlanId)
      content = editingPlan ? <NewPlanScreen theme={theme} initialApps={selectedApps} initialPlan={editingPlan} onBack={back} onSave={draft => { void savePlan(draft) }}/> : null
      break
    }
    case 'settings': content = <SettingsScreen theme={theme} appearance={appearance} colorScheme={colorScheme} onAppearance={setAppearance} notifications={notifications} onNotifications={setNotifications} selectedApps={selectedApps} onApps={setSelectedApps} onBack={back} onExit={() => { selectTab('home'); setScreen('welcome') }} onStartTour={() => setTourStep(0)}/>; break
    case 'editProfile': content = <EditProfileScreen theme={theme} profile={profile} onBack={back} onSave={value => { setProfile(value); back() }}/>; break
    case 'about': content = <AboutScreen theme={theme} onBack={back}/>; break
    case 'feedback': content = <FeedbackScreen theme={theme} onBack={back}/>; break
    case 'intro': content = <IntroScreen theme={theme} onBack={back} onLater={() => selectTab('home')} onNext={() => navigate('questions')}/>; break
    case 'questions': content = <QuestionsScreen theme={theme} answers={answers} onAnswersChange={setAnswers} onBack={back} onComplete={value => { completeQuestionnaire(value); setRoutes([activeTab, 'guidedPlan']) }}/>; break
    case 'guidedPlan': content = <GuidedPlanScreen theme={theme} onFinish={finishGuidedPlan}/>; break
  }
  return <SafeAreaProvider><View onLayout={hideNativeSplash} style={{ flex: 1, backgroundColor: '#FFFFFF' }}>{!isLoading && screen === 'app' ? <View style={{ flex: 1, backgroundColor: theme.surface }}>
    <View style={{ flex: 1 }} accessibilityElementsHidden={tourActive} importantForAccessibility={tourActive ? 'no-hide-descendants' : 'auto'}>
    <StatusBar barStyle={theme.dark ? 'light-content' : 'dark-content'}/>
    <View style={{ flex: 1 }}>{content}</View>
    <BottomNavigation theme={theme} selected={activeTab} onSelect={selectTab} onTabLayout={setTourTargets} notificationCount={notifications ? Math.max(0, notificationCount - read.length) : 0}/>
    </View>
    {tourActive && tourProgress && <AppTourOverlay theme={theme} step={tourProgress.step} target={tourStep?.tab ? tourTargets[tourStep.tab] : undefined} sessionOnly={tour.sessionOnly} onPrevious={() => setTourStep(Math.max(0, tourProgress.step - 1))} onNext={() => tourProgress.step === appTourSteps.length - 1 ? finishTour('completed') : setTourStep(tourProgress.step + 1)} onSkip={() => finishTour('skipped')}/>}
  </View> : content}</View></SafeAreaProvider>
}
