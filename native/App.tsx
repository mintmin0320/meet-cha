import { StatusBar } from "expo-status-bar"
import { StyleSheet, View } from "react-native"
import { WebView } from "react-native-webview"

/**
 * 앱이 여는 웹 주소. 빌드할 때 정해진다 — 값이 없으면 이 머신에서 띄운 웹을 연다.
 * 화면은 전부 이 주소에서 온다. 앱에는 화면 코드가 없다.
 */
const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? "http://localhost:3000"

/** 앱 전체가 웹뷰 하나다. */
export default function App() {
  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <WebView source={{ uri: WEB_URL }} style={styles.web} />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  web: { flex: 1 },
})
