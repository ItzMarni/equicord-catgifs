/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { CspPolicies, ImageSrc } from "@main/csp";
import type { IpcMainInvokeEvent } from "electron";

CspPolicies["catgifs.marni.cc"] = ImageSrc;

const MAX_BYTES = 24 * 1024 * 1024;
const MEDIA_HOSTS = /(^|\.)(discordapp\.(com|net)|tenor\.com|klipy\.com|giphy\.com)$/;

export async function download(_: IpcMainInvokeEvent, src: string): Promise<{ data: Uint8Array<ArrayBuffer>; type: string; } | { error: string; }> {
    const url = new URL(src);
    if (url.protocol !== "https:" || !MEDIA_HOSTS.test(url.hostname)) return { error: "GIFs from this site can't be uploaded." };

    try {
        const res = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(30_000) });
        if (!res.ok) return { error: `Could not download this GIF (HTTP ${res.status}).` };

        const type = res.headers.get("content-type")?.split(";")[0] ?? "";
        if (!type.startsWith("image/") && type !== "video/mp4") return { error: "That isn't a GIF, image or MP4." };
        if (Number(res.headers.get("content-length")) > MAX_BYTES) return { error: "This file is over the 24 MiB limit." };

        return { data: new Uint8Array(await res.arrayBuffer()), type };
    } catch {
        return { error: "Could not download this GIF." };
    }
}
