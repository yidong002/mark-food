import { createApp } from 'vue';
import { createPinia } from 'pinia';
import './app.scss';

const App = createApp({
  onShow(_options) {},
});

App.use(createPinia());

export default App;
