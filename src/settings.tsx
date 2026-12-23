/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import * as DataStore from "@api/DataStore";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { sleep } from "@utils/misc";
import { OptionType } from "@utils/types";
import { React, showToast } from "@webpack/common";

const DEFAULT_ENDPOINT = "https://catgifs.marni.cc";

function isAllowedEndpoint(value: string) {
    if (!URL.canParse(value)) return false;
    const { origin, hostname } = new URL(value);
    return origin === DEFAULT_ENDPOINT || hostname === "localhost" || hostname === "127.0.0.1";
}

export const settings = definePluginSettings({
    keepPickerOpen: {
        type: OptionType.BOOLEAN,
        description: "Keep the picker open after sending a GIF.",
        default: false
    },
    apiEndpoint: {
        type: OptionType.STRING,
        displayName: "API Base URL",
        description: "CatGIFs server to use. Accepts catgifs.marni.cc or a localhost address.",
        default: DEFAULT_ENDPOINT,
        isValid: (value: string) => isAllowedEndpoint(value) || "Use https://catgifs.marni.cc or a localhost address."
    },
    connection: {
        type: OptionType.COMPONENT,
        component: Connection
    }
});

export function apiUrl(path: string) {
    const { apiEndpoint } = settings.store;
    return new URL(path, isAllowedEndpoint(apiEndpoint) ? apiEndpoint : DEFAULT_ENDPOINT);
}

export const tokenKey = () => `catgifs-upload-token:${apiUrl("/").origin}`;

const POLL_ERRORS: Record<string, string> = {
    expired: "That code expired. Try connecting again.",
    access_denied: "CatGIFs denied this connection.",
    device_limit_reached: "Your account has too many connected devices."
};

async function post(path: string, body: object, signal: AbortSignal) {
    const res = await fetch(apiUrl(path), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal
    });
    return { status: res.status, data: await res.json() };
}

async function connect(signal: AbortSignal, onCode: (code: string) => void) {
    const key = tokenKey();
    const { status, data: grant } = await post("/api/equicord/device", { device_name: "Discord client" }, signal);
    if (status !== 200) throw new Error(status === 429 ? "Too many attempts. Try again in a minute." : "Could not reach CatGIFs.");

    const approvalUrl = new URL(grant.verification_uri_complete);
    if (approvalUrl.origin !== apiUrl("/").origin) throw new Error("CatGIFs returned an invalid approval link.");
    onCode(grant.user_code);
    VencordNative.native.openExternal(approvalUrl.href);

    let interval = grant.interval * 1000;
    while (true) {
        await sleep(interval);
        const { status, data } = await post("/api/equicord/token", { device_code: grant.device_code }, signal);

        if (data.status === "authorized") return DataStore.set(key, data.access_token);
        if (status === 429) interval += 5000;
        else if (data.status !== "authorization_pending") throw new Error(POLL_ERRORS[data.status] ?? "Could not connect to CatGIFs.");
    }
}

function Connection() {
    const { apiEndpoint } = settings.use(["apiEndpoint"]);
    const [connected, setConnected] = React.useState(false);
    const [code, setCode] = React.useState<string | null>(null);
    const [busy, setBusy] = React.useState(false);
    const abort = React.useRef<AbortController | null>(null);

    React.useEffect(() => {
        DataStore.get(tokenKey()).then(token => setConnected(!!token));
        return () => abort.current?.abort();
    }, [apiEndpoint]);

    async function onConnect() {
        const controller = abort.current = new AbortController();
        setBusy(true);
        try {
            await connect(controller.signal, setCode);
            setConnected(true);
        } catch (e) {
            if (!controller.signal.aborted) showToast({ text: e instanceof Error ? e.message : String(e), variant: "critical" });
        }
        setBusy(false);
        setCode(null);
    }

    async function onDisconnect() {
        await DataStore.del(tokenKey());
        setConnected(false);
    }

    return (
        <div className="catgifs-connection">
            <span>
                {connected
                    ? "Connected. Right click a GIF in Discord to upload it."
                    : code
                        ? `Approve code ${code} in your browser.`
                        : "Connect your CatGIFs account to upload GIFs from Discord."}
            </span>
            {connected
                ? <>
                    <Button size="small" onClick={() => VencordNative.native.openExternal(apiUrl("/settings/equicord").href)}>Manage devices</Button>
                    <Button size="small" variant="secondary" onClick={onDisconnect}>Disconnect</Button>
                </>
                : <Button size="small" disabled={busy} onClick={onConnect}>{busy ? "Waiting for approval" : "Connect"}</Button>}
        </div>
    );
}
