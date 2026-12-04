import React, { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { Check, Circle } from 'lucide-react-native'
import { Button, Header, Notice, Page, ui } from '../../../shared/components/AppUI'
import type { Question, QuestionAnswer } from '../../../shared/models/questionnaire'
import { getQuestions } from '../../../shared/services/questions'
import type { AppTheme } from '../../../shared/theme/appTheme'

type QuestionState = { status: 'loading' | 'error' } | { status: 'ready'; questions: Question[] }

export function QuestionsScreen({ theme, answers, onAnswersChange, onBack, onComplete }: {
  theme: AppTheme
  answers: QuestionAnswer[]
  onAnswersChange: (answers: QuestionAnswer[]) => void
  onBack: () => void
  onComplete: (answers: QuestionAnswer[]) => void
}) {
  const [state, setState] = useState<QuestionState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [index, setIndex] = useState(0)
  const [showError, setShowError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setState({ status: 'loading' })
    getQuestions(controller.signal).then(questions => {
      if (!controller.signal.aborted) setState({ status: 'ready', questions })
    }).catch(() => {
      if (!controller.signal.aborted) setState({ status: 'error' })
    })
    return () => controller.abort()
  }, [attempt])

  const retry = () => { setIndex(0); setShowError(false); setAttempt(current => current + 1) }
  if (state.status !== 'ready' || !state.questions.length) {
    return <Page theme={theme} header={<Header theme={theme} particles title="Introvragen" onBack={onBack} minimumHeight={230}/>}>
      {state.status === 'loading' ? <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', gap: 16, marginTop: 16 }}>
        <ActivityIndicator size="large" color={theme.primary} accessibilityLabel="Vragen laden"/>
        <Text style={[ui.body, { color: theme.muted }]}>De vragen worden geladen…</Text>
      </View> : <Notice theme={theme}>{state.status === 'error'
        ? 'De vragen konden niet worden geladen. Controleer je verbinding en probeer het opnieuw.'
        : 'Er zijn nog geen vragen beschikbaar. Probeer het later opnieuw.'}</Notice>}
      <View style={ui.spacer}/>
      <View style={[ui.row, { marginBottom: 32 }]}>
        <Button theme={theme} title="Terug" onPress={onBack} secondary/>
        {state.status !== 'loading' && <View style={{ flex: 1 }}><Button theme={theme} title="Opnieuw proberen" onPress={retry}/></View>}
      </View>
    </Page>
  }

  const { questions } = state
  const question = questions[index]
  const selected = answers.find(answer => answer.questionId === question.id)?.questionOptionId
  const isLast = index === questions.length - 1
  const previous = () => { setShowError(false); if (index === 0) onBack(); else setIndex(index - 1) }
  const next = () => {
    if (!question.options.some(option => option.id === selected)) { setShowError(true); return }
    setShowError(false)
    if (!isLast) { setIndex(index + 1); return }

    // Alleen keuzes die nog bij de geladen vragen en opties horen mogen mee.
    const completedAnswers: QuestionAnswer[] = []
    for (let questionIndex = 0; questionIndex < questions.length; questionIndex++) {
      const current = questions[questionIndex]
      const answer = answers.find(value => value.questionId === current.id && current.options.some(option => option.id === value.questionOptionId))
      if (!answer) { setIndex(questionIndex); setShowError(true); return }
      completedAnswers.push(answer)
    }
    onComplete(completedAnswers)
  }

  return <Page theme={theme} header={<Header theme={theme} particles onBack={previous} minimumHeight={230}>
    <Text style={{ color: theme.ink, fontSize: 13, marginTop: 8 }}>Vraag {index + 1} van {questions.length}</Text>
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: questions.length, now: index + 1 }} style={{ height: 6, backgroundColor: theme.active, borderRadius: 3, marginTop: 8 }}><View style={{ width: `${(index + 1) / questions.length * 100}%`, height: 6, borderRadius: 3, backgroundColor: theme.primary }}/></View>
    <Text accessibilityRole="header" style={[ui.title, { color: theme.ink, marginTop: 14, fontSize: 29 }]}>Introvragen</Text>
  </Header>}>
    <Text style={[ui.body, { color: theme.muted, marginBottom: 10, marginHorizontal: 8, lineHeight: 20 }]}>Kies het antwoord dat het beste bij jou past.</Text>
    <Text accessibilityRole="header" style={[ui.heading, { color: theme.ink, marginHorizontal: 8, marginBottom: 12, fontSize: 19, lineHeight: 24 }]}>{question.text}</Text>
    <View accessibilityRole="radiogroup" accessibilityLabel={`Antwoorden voor vraag ${index + 1}`} style={{ gap: 8 }}>{question.options.map(option => {
      const checked = selected === option.id
      return <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{ checked }} onPress={() => {
        onAnswersChange([...answers.filter(answer => answer.questionId !== question.id), { questionId: question.id, questionOptionId: option.id }])
        setShowError(false)
      }} style={{ minHeight: 56, paddingHorizontal: 18, paddingVertical: 13, borderRadius: 20, borderWidth: checked ? 2 : 1, borderColor: checked ? theme.primary : theme.border, backgroundColor: checked ? theme.soft : theme.card, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text style={{ flex: 1, color: theme.ink, fontSize: 15, fontWeight: '700' }}>{option.text}</Text>
        {checked ? <Check color={theme.primary} size={22}/> : <Circle color={theme.border} size={22}/>}
      </Pressable>
    })}</View>
    {showError && <Notice theme={theme}>Kies een antwoord om verder te gaan.</Notice>}
    <View style={ui.spacer}/><View style={[ui.row, { marginBottom: 32 }]}><Button theme={theme} title="Vorige" onPress={previous} secondary/><View style={{ flex: 1 }}><Button theme={theme} title={isLast ? 'Afronden' : 'Volgende'} onPress={next}/></View></View>
  </Page>
}
