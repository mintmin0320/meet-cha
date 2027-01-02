import { registerRootComponent } from "expo"

// 기기가 앱을 화면 없이 깨워도 작업을 찾을 수 있게 가장 먼저 읽는다.
import "./src/backgroundTracking"

import App from "./App"

registerRootComponent(App)
