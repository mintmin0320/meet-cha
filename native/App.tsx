import { StatusBar } from "expo-status-bar"
import {
  NATIVE_EVENT,
  readWebMessage,
  writeMessage,
  type NativeMessage,
} from "@meet-cha/bridge"
import { useCallback, useEffect, useRef, useState } from "react"
import { AppState, Linking, StyleSheet } from "react-native"
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context"
import { WebView } from "react-native-webview"

import {
  backgroundReporter,
  onTicketMissing,
  ticketKeeper,
} from "./src/backgroundTracking"
import {
  askBackgroundPermission,
  askLocation,
  readBackgroundPermission,
  watchLocation,
} from "./src/deviceLocation"
import { LoadFailed } from "./src/LoadFailed"
import { createLocationRelay, type LocationRelay } from "./src/locationRelay"
import {
  createPermissionRelay,
  type PermissionRelay,
} from "./src/permissionRelay"
import {
  isOurWeb,
  staysOnPage,
  WEB_URL,
  whereToOpen,
  whereToReopen,
} from "./src/webAddress"

/** 다시 띄우고 이 안에 또 내려가면 그 화면이 문제다. 되풀이하지 않고 알린다 */
const UNLOADED_AGAIN_MS = 10_000

/**
 * 앱 전체가 웹뷰 하나다. 앱이 직접 하는 일은 여덟뿐이다:
 * 화면을 기기의 안전한 영역 안에 두고, 뒤로 쓸면 웹의 앞 화면으로 가고,
 * 우리 것이 아닌 주소는 밖으로 넘기고, 화면을 못 받으면 알리고,
 * 웹이 위치를 달라고 하면 기기의 위치를 읽어 넘기고, 웹이 준 올리기 표를 가지고 있고,
 * 웹이 까닭을 알린 뒤 물어 달라고 하면 「항상 허용」을 묻고, 화면이 꺼진 동안 그 표로 위치를 올린다.
 */
export default function App() {
  // 못 받았을 때 「다시 시도」는 웹뷰를 새로 띄운다 — 실패한 웹뷰에는 다시 읽을 화면이 없다.
  const [attempt, setAttempt] = useState({ count: 0, address: WEB_URL })
  const [failed, setFailed] = useState(false)

  // 웹뷰에서 쓰는 것은 「웹에 스크립트를 건넨다」 하나다.
  const webView = useRef<{ injectJavaScript(script: string): void } | null>(
    null,
  )
  /** 지금 떠 있는 웹 화면의 주소 */
  const shown = useRef<string | null>(null)
  /** 뒤에 있는 동안 iOS 가 웹 화면을 내렸다. 앞으로 오면 다시 띄운다 */
  const unloaded = useRef(false)
  const reopenedAt = useRef(0)
  const relay = useRef<LocationRelay | null>(null)
  relay.current ??= createLocationRelay({
    ask: askLocation,
    watch: watchLocation,
    send: (message) => webView.current?.injectJavaScript(deliver(message)),
  })
  const permission = useRef<PermissionRelay | null>(null)
  permission.current ??= createPermissionRelay({
    read: readBackgroundPermission,
    ask: askBackgroundPermission,
    openSettings: () => Linking.openSettings(),
    send(message) {
      webView.current?.injectJavaScript(deliver(message))
      // 방금 허락받았으면 여기서부터 화면을 꺼도 된다.
      void backgroundReporter.match()
    },
    every(run, intervalMs) {
      const timer = setInterval(run, intervalMs)
      return () => clearInterval(timer)
    },
  })

  /** 웹뷰를 새로 띄워 보던 화면을 다시 연다 */
  const reopen = useCallback(() => {
    unloaded.current = false
    reopenedAt.current = Date.now()
    setFailed(false)
    setAttempt((before) => ({
      count: before.count + 1,
      address: whereToReopen(shown.current, WEB_URL),
    }))
  }, [])

  useEffect(() => {
    const stopListening = onTicketMissing(() =>
      webView.current?.injectJavaScript(
        deliver({ type: "reportTicket.missing" }),
      ),
    )
    // 지난번에 켜 둔 추적이 남아 있을 수 있다. 지금 표와 권한에 맞춘다.
    void backgroundReporter.match()

    // 설정에서 권한을 바꾸고 돌아왔거나, 꺼진 사이에 표가 막혔을 수 있다.
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") void backgroundReporter.wentBack()
      if (state !== "active") return
      if (unloaded.current) reopen()
      void permission.current?.resumed()
      void backgroundReporter.cameToFront()
    })
    return () => {
      stopListening()
      subscription.remove()
    }
  }, [reopen])

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar style="dark" />
        {failed ? (
          <LoadFailed onRetry={reopen} />
        ) : (
          <WebView
            key={attempt.count}
            ref={(instance) => {
              webView.current = instance
            }}
            source={{ uri: attempt.address }}
            style={styles.web}
            allowsBackForwardNavigationGestures
            onShouldStartLoadWithRequest={(request) => {
              if (whereToOpen(request, WEB_URL) === "here") return true

              // 열 수 있는 앱이 없는 주소일 수 있다. 그때는 아무 일도 없다.
              Linking.openURL(request.url).catch(() => {})
              return false
            }}
            // 웹 화면이 통째로 다시 뜬다. 위치를 묻던 쪽이 사라졌으니 추적을 닫는다 — 새 화면이 다시 묻는다.
            // 주소의 # 뒤만 바뀌는 이동은 문서가 그대로라 닫지 않는다.
            onLoadStart={({ nativeEvent }) => {
              if (staysOnPage(nativeEvent.url, shown.current)) return
              relay.current?.stop()
              permission.current?.stop()
            }}
            onNavigationStateChange={({ url }) => {
              shown.current = url
            }}
            onMessage={(event) => {
              // 모르는 메시지는 버린다. 웹이 앱보다 새 판일 수 있다.
              // 화면 안의 다른 출처 틀도 앱에 말을 걸 수 있다. 우리 웹이 보낸 것만 듣는다.
              if (!isOurWeb(event.nativeEvent.url, WEB_URL)) return
              const message = readWebMessage(event.nativeEvent.data)
              if (!message) return
              switch (message.type) {
                case "reportTicket.keep":
                case "reportTicket.drop":
                  void ticketKeeper
                    .receive(message)
                    .then(() => backgroundReporter.match())
                  break
                case "backgroundPermission.check":
                case "backgroundPermission.unwatch":
                case "backgroundPermission.ask":
                case "backgroundPermission.openSettings":
                  void permission.current?.receive(message)
                  break
                default:
                  relay.current?.receive(message)
              }
            }}
            // 메모리가 모자라면 iOS 가 웹 화면만 내린다. 그대로 두면 하얀 화면이 남는다.
            onContentProcessDidTerminate={() => {
              relay.current?.stop()
              permission.current?.stop()
              if (AppState.currentState !== "active") unloaded.current = true
              else if (Date.now() - reopenedAt.current < UNLOADED_AGAIN_MS)
                setFailed(true)
              else reopen()
            }}
            onError={() => {
              // 화면이 사라진다. 위치를 받을 쪽이 없으니 추적도 닫는다.
              relay.current?.stop()
              permission.current?.stop()
              setFailed(true)
            }}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

/**
 * 메시지를 웹에 건네는 스크립트. 웹의 창에 우리 이름의 사건을 일으킨다 —
 * 화면 안의 다른 출처 틀은 이 사건을 일으킬 수 없다.
 */
function deliver(message: NativeMessage): string {
  const detail = JSON.stringify(writeMessage(message))
  return `window.dispatchEvent(new CustomEvent(${JSON.stringify(NATIVE_EVENT)}, { detail: ${detail} })); true;`
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  web: { flex: 1 },
})
