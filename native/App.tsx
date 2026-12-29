import { StatusBar } from "expo-status-bar"
import { useState } from "react"
import { Linking, StyleSheet } from "react-native"
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context"
import { WebView } from "react-native-webview"

import { LoadFailed } from "./src/LoadFailed"
import { WEB_URL, whereToOpen } from "./src/webAddress"

/**
 * 앱 전체가 웹뷰 하나다. 앱이 직접 하는 일은 넷뿐이다:
 * 화면을 기기의 안전한 영역 안에 두고, 뒤로 쓸면 웹의 앞 화면으로 가고,
 * 우리 것이 아닌 주소는 밖으로 넘기고, 화면을 못 받으면 알린다.
 */
export default function App() {
  // 못 받았을 때 「다시 시도」는 웹뷰를 새로 띄운다 — 실패한 웹뷰에는 다시 읽을 화면이 없다.
  const [attempt, setAttempt] = useState(0)
  const [failed, setFailed] = useState(false)

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar style="dark" />
        {failed ? (
          <LoadFailed
            onRetry={() => {
              setFailed(false)
              setAttempt((before) => before + 1)
            }}
          />
        ) : (
          <WebView
            key={attempt}
            source={{ uri: WEB_URL }}
            style={styles.web}
            allowsBackForwardNavigationGestures
            onShouldStartLoadWithRequest={(request) => {
              if (whereToOpen(request, WEB_URL) === "here") return true

              // 열 수 있는 앱이 없는 주소일 수 있다. 그때는 아무 일도 없다.
              Linking.openURL(request.url).catch(() => {})
              return false
            }}
            onError={() => setFailed(true)}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  web: { flex: 1 },
})
