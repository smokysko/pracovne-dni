import React from 'react';
import ReactDOM from 'react-dom/client';
import PracovneDni from './PracovneDni';

const el = document.getElementById('pd-app');
if (el && !(el as any).__mounted) {
  (el as any).__mounted = true;
  ReactDOM.createRoot(el).render(
    <React.StrictMode>
      <PracovneDni />
    </React.StrictMode>
  );
}
