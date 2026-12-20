import { render } from 'preact';
import { StatusBar } from '@capacitor/status-bar';
import { App } from './app';
import './styles.css';

StatusBar.hide().catch(() => {});
render(<App />, document.getElementById('app')!);
