import { Pressable, StyleSheet, Text, View } from "react-native"

type LoadFailedProps = {
  onRetry: () => void
}

/**
 * 웹 화면을 받지 못했을 때 앱이 직접 그리는 단 하나의 화면.
 * 웹이 뜨지 않았으니 웹의 고장 화면도 없다 — 여기서 알리고 다시 시도하게 한다.
 */
export function LoadFailed({ onRetry }: LoadFailedProps) {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>화면을 불러오지 못했어요</Text>
      <Text style={styles.body}>
        인터넷 연결을 확인하고 다시 시도해 주세요.
      </Text>
      <Pressable
        accessibilityRole="button"
        testID="retry"
        style={styles.button}
        onPress={onRetry}
      >
        <Text style={styles.buttonText}>다시 시도</Text>
      </Pressable>
    </View>
  )
}

// 색과 모서리는 웹의 포인트 컬러(파랑)와 버튼을 따른다.
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 16,
    backgroundColor: "#fff",
  },
  title: { fontSize: 26, fontWeight: "700", color: "#161B33" },
  body: { marginTop: 12, fontSize: 16, lineHeight: 24, color: "#525B7A" },
  button: {
    marginTop: 32,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: "#2F4BE0",
  },
  buttonText: { fontSize: 18, fontWeight: "700", color: "#fff" },
})
