import { useEffect, useState } from 'react';
import { checkHealth, describeError } from './lib/api';
import { normalizeServerUrl, readServerUrl, saveServerUrl } from './lib/storage';
import { ServerGate } from './components/ServerGate';
import { Workspace } from './components/Workspace';
function initialState() {
    const saved = readServerUrl();
    return {
        url: saved,
        connectedUrl: null,
        phase: saved ? 'checking' : 'gate',
        health: null,
        error: null,
    };
}
export function App() {
    const [state, setState] = useState(initialState);
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [state.phase]);
    useEffect(() => {
        if (state.phase !== 'checking' || !state.url)
            return;
        let active = true;
        const checkingUrl = state.url;
        checkHealth(checkingUrl)
            .then((health) => {
            if (!active)
                return;
            saveServerUrl(checkingUrl);
            setState((current) => current.url === checkingUrl && current.phase === 'checking'
                ? {
                    ...current,
                    connectedUrl: checkingUrl,
                    phase: 'connected',
                    health,
                    error: null,
                }
                : current);
        })
            .catch((error) => {
            if (!active)
                return;
            setState((current) => current.url === checkingUrl && current.phase === 'checking'
                ? { ...current, phase: 'gate', error: describeError(error) }
                : current);
        });
        return () => {
            active = false;
        };
    }, [state.phase, state.url]);
    function handleConnect(rawUrl) {
        const normalized = normalizeServerUrl(rawUrl);
        if (!normalized) {
            setState((current) => ({
                ...current,
                phase: 'gate',
                error: 'Введите корректный HTTP- или HTTPS-адрес, например http://localhost:3000.',
            }));
            return;
        }
        setState((current) => ({ ...current, url: normalized, phase: 'checking', error: null }));
    }
    function handleEditServer() {
        setState((current) => ({ ...current, phase: 'gate', error: null }));
    }
    function handleCancelEdit() {
        setState((current) => current.connectedUrl && current.health
            ? {
                ...current,
                url: current.connectedUrl,
                phase: 'connected',
                error: null,
            }
            : current);
    }
    if (state.phase === 'connected' && state.connectedUrl && state.health) {
        return (<Workspace key={state.connectedUrl} baseUrl={state.connectedUrl} health={state.health} onChangeServer={handleEditServer}/>);
    }
    return (<ServerGate initialValue={state.url ?? ''} checking={state.phase === 'checking'} error={state.error} canCancel={Boolean(state.connectedUrl && state.health)} onConnect={handleConnect} onCancel={handleCancelEdit}/>);
}
