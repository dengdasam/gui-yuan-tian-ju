import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'
import Icon from './components/Icon.vue'
import './assets/styles/main.css'
import { applySettings } from './composables/useSettings'

applySettings()

const app = createApp(App)
app.component('Icon', Icon)
app.use(createPinia())
app.use(router)
app.mount('#app')
