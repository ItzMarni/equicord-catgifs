/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import * as DataStore from "@api/DataStore";
import { PluginNative } from "@utils/types";
import { showToast } from "@webpack/common";

import { apiUrl, tokenKey } from "./settings";

export const Native = VencordNative.pluginHelpers.CatGIFs as PluginNative<typeof import("./native")> | undefined;

async function upload(src: string) {
    const key = tokenKey();
    const token = await DataStore.get<string>(key);
    if (!token) throw new Error("Connect CatGIFs in the plugin settings first.");

    const url = new URL(src, location.href);
    // Discord previews GIFs as resized webp. Without these it serves the original.
    if (url.pathname.endsWith(".gif")) ["format", "width", "height", "quality", "animated"].forEach(p => url.searchParams.delete(p));

    const media = await Native!.download(url.href);
    if ("error" in media) throw new Error(media.error);

    const body = new FormData();
    body.append("file", new Blob([media.data], { type: media.type }), url.pathname.split("/").pop() || "discord.gif");
    const res = await fetch(apiUrl("/api/equicord/uploads"), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body
    });
    if (res.ok) return;

    if (res.status === 401) {
        await DataStore.del(key);
        throw new Error("Your CatGIFs connection expired. Reconnect in the plugin settings.");
    }
    const { error } = await res.json().catch(() => ({}));
    throw new Error(error ?? "CatGIFs could not accept this GIF.");
}

export async function uploadGif(src: string) {
    try {
        await upload(src);
        showToast({ text: "GIF submitted to CatGIFs for review.", variant: "success" });
    } catch (e) {
        showToast({ text: e instanceof Error ? e.message : String(e), variant: "critical" });
    }
}
