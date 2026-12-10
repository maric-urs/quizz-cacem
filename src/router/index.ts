import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import HostView from '@/views/HostView.vue'
import PlayerView from '@/views/PlayerView.vue'
import DisplayView from '@/views/DisplayView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/animateur', name: 'host-new', component: HostView },
    { path: '/animateur/:code', name: 'host', component: HostView },
    { path: '/jouer', name: 'player-join', component: PlayerView },
    { path: '/jouer/:code', name: 'player', component: PlayerView },
    { path: '/ecran/:code', name: 'display', component: DisplayView },
  ],
})

export default router