import './bootstrap';
import '../css/app.css';

import { createRoot } from 'react-dom/client';
import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import RagChatWidget from './Components/RagChatWidget';

createInertiaApp({
    title: (title) => (title ? `${title} - EasyFisio` : 'EasyFisio'),
    resolve: (name) =>
        resolvePageComponent(`./Pages/${name}.jsx`, import.meta.glob('./Pages/**/*.jsx')),
    setup({ el, App, props }) {
        const root = createRoot(el);
        root.render(
            <>
                <App {...props} />
                <RagChatWidget />
            </>,
        );
    },
    progress: {
        color: '#7C3AED',
    },
});
