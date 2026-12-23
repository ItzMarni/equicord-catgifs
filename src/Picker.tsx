/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { copyWithToast } from "@utils/discord";
import { useAwaiter } from "@utils/react";
import { ContextMenuApi, ExpressionPickerStore, Menu, React, ScrollerThin } from "@webpack/common";
import type { UIEvent } from "react";

import { apiUrl, settings } from "./settings";

export type SelectGIF = (gif: { url: string; }) => void;

const COLUMN_WIDTH = 200;

async function fetchGifs(): Promise<string[]> {
    const res = await fetch(apiUrl("/api/gifs"));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
}

function openGifMenu(event: UIEvent, url: string) {
    ContextMenuApi.openContextMenu(event, () => (
        <Menu.Menu navId="catgifs-item" onClose={ContextMenuApi.closeContextMenu} aria-label="CatGIFs">
            <Menu.MenuItem id="catgifs-copy-link" label="Copy GIF Link" action={() => copyWithToast(url)} />
        </Menu.Menu>
    ));
}

export function Picker({ onSelectGIF }: { onSelectGIF: SelectGIF; }) {
    const { apiEndpoint } = settings.use(["apiEndpoint"]);
    const { activeViewType, activeChannelId } = ExpressionPickerStore.useExpressionPickerStore();
    const [retries, setRetries] = React.useState(0);
    const [gifs, error, pending] = useAwaiter(fetchGifs, { fallbackValue: [], deps: [apiEndpoint, retries] });
    const [columns, setColumns] = React.useState(2);
    const panel = React.useRef<HTMLDivElement>(null);

    React.useLayoutEffect(() => {
        const observer = new ResizeObserver(([{ contentRect }]) => setColumns(Math.max(2, Math.floor(contentRect.width / COLUMN_WIDTH))));
        observer.observe(panel.current!);
        return () => observer.disconnect();
    }, []);

    function send(url: string) {
        onSelectGIF({ url });
        // Discord closes the picker on send, reopening in the same tick keeps it mounted
        if (settings.store.keepPickerOpen) ExpressionPickerStore.openExpressionPicker("catgifs", activeViewType, activeChannelId ?? undefined);
    }

    return (
        <div id="catgifs-picker-tab-panel" role="tabpanel" aria-labelledby="catgifs-picker-tab" className="catgifs-panel" ref={panel}>
            {pending || error
                ? <div className="catgifs-state">
                    {pending ? "Loading GIFs..." : "Could not load CatGIFs."}
                    {error && <Button size="small" variant="secondary" onClick={() => setRetries(n => n + 1)}>Try again</Button>}
                </div>
                : <ScrollerThin className="catgifs-grid">
                    {Array.from({ length: columns }, (_, column) => (
                        <div key={column} className="catgifs-column">
                            {gifs.filter((_, i) => i % columns === column).map(url => (
                                <Button
                                    key={url}
                                    variant="none"
                                    size="min"
                                    className="catgifs-gif"
                                    aria-label="Send cat GIF"
                                    onClick={() => send(url)}
                                    onContextMenu={e => openGifMenu(e, url)}
                                >
                                    <img src={url} alt="" loading="lazy" decoding="async" />
                                </Button>
                            ))}
                        </div>
                    ))}
                </ScrollerThin>}
        </div>
    );
}
