import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';

import { store } from '../model';
import '../styles';
import { App } from './App';

const root = document.getElementById('root');
if (!root) {
  throw new Error('Не найден корневой элемент');
}

createRoot(root).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
);
