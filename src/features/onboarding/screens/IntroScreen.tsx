import React, { useContext } from 'react'
import { Text, useWindowDimensions, View } from 'react-native'
import { Button, Header, Page, ui } from '../../../shared/components/AppUI'
import { Landscape } from '../../auth/components/Landscape'
import { colors } from '../../../shared/theme/colors'
import type { AppTheme } from '../../../shared/theme/appTheme'
import { AmbientParticles } from '../../../shared/components/AmbientParticles'
import { TabPageContext } from '../../../shared/components/TabPager'

export function IntroScreen({ theme, onBack, onLater, onNext }: { theme: AppTheme; onBack?: () => void; onLater: () => void; onNext: () => void }) {
  const { height } = useWindowDimensions()
  const inTabPager = useContext(TabPageContext) !== undefined
  const headerHeight = inTabPager ? 160 : Math.max(245, Math.min(height * 0.35, 300))
  return <Page theme={theme} header={
    <View style={{ minHeight: headerHeight, backgroundColor: inTabPager ? 'transparent' : theme.skyBottom }}>
      {inTabPager ? <AmbientParticles theme={theme}/> :
        <Landscape theme={theme.dark ? colors.dark : colors.light} sunrise skyContent={<AmbientParticles theme={theme}/>}/>}
      <Header theme={theme} title="Een paar vragen." titleMarginTop={inTabPager ? 40 : 0} onBack={onBack} transparent minimumHeight={inTabPager ? 160 : 190}/>
    </View>
  }>
    <Text style={[ui.body, { color: theme.ink, fontSize: 17, lineHeight: 23, marginHorizontal: 8, marginTop: 8 }]}>Beantwoord een paar korte vragen over jouw gewoontes en rust.</Text>
    <Text style={[ui.body, { color: theme.muted, fontSize: 13, lineHeight: 19, marginHorizontal: 8, marginTop: 12 }]}>Je antwoorden blijven tijdens deze sessie bewaard. Een persoonlijk 14-daags plan wordt nog niet automatisch samengesteld.</Text>
    <View style={ui.spacer}/>
    <View style={[ui.row, { marginBottom: 32 }]}>
      <Button theme={theme} title="Later" secondary onPress={onLater}/>
      <View style={{ flex: 1 }}><Button theme={theme} title="Volgende" onPress={onNext}/></View>
    </View>
  </Page>
}
