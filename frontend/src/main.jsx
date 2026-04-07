import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { store } from './store/index.js';
import App from './App.jsx';
import AppErrorBoundary from './components/system/AppErrorBoundary.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <AppErrorBoundary>
          <App />
          <ToastContainer
            position="top-right"
            autoClose={2500}
            closeOnClick
            pauseOnHover
            theme="light"
            toastStyle={{ fontFamily: 'Barlow, sans-serif', fontSize: '13px' }}
          />
        </AppErrorBoundary>
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);

