/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { NavContextMenuPatchCallback } from "@api/ContextMenu";
import ErrorBoundary from "@components/ErrorBoundary";
import definePlugin from "@utils/types";
import { Menu } from "@webpack/common";
import type { ComponentType, PropsWithChildren } from "react";

import { Picker, type SelectGIF } from "./Picker";
import { settings } from "./settings";
import managedStyle from "./styles.css?managed";
import { Native, uploadGif } from "./upload";

type TabProps = PropsWithChildren<{
    id: string;
    "aria-controls": string;
    "aria-selected": boolean;
    isActive: boolean;
    viewType: string;
}>;

const addUploadItem = (children: Parameters<NavContextMenuPatchCallback>[0], src?: string) => {
    if (!src || !Native) return;
    children.push(<Menu.MenuItem id="catgifs-upload" key="catgifs-upload" label="Upload to CatGIFs" action={() => uploadGif(src)} />);
};

export default definePlugin({
    name: "CatGIFs",
    description: "Adds a CatGIFs tab to the expression picker.",
    authors: [{ name: "marni_", id: 282905846457827330n }],
    tags: ["Chat", "Media"],
    enabledByDefault: true,
    settings,
    managedStyle,

    contextMenus: {
        "gif-picker": (children, props) => addUploadItem(children, props?.gif?.gifSrc ?? props?.gif?.src),
        "message": (children, props) => addUploadItem(children, props?.itemVideoSrc ?? props?.itemSrc),
        "image-context": (children, props) => addUploadItem(children, props?.src)
    },

    patches: [
        {
            // This module holds both the old picker and the redesign, so every match has to be global
            find: "#{intl::EXPRESSION_PICKER_CATEGORIES_A11Y_LABEL}",
            group: true,
            replacement: [
                {
                    match: /children:\[(?:\i,)+(?=\i&&\i&&\(0,\i\.jsx\)\((\i),\{id:\i\.\i,"aria-controls":\i\.\i,"aria-selected":(\i)===\i\.\i\.SOUNDBOARD)/g,
                    replace: "$&$self.renderTab($1,$2,arguments[0].onSelectGIF),"
                },
                {
                    // Take onSelectGIF from the props. The redesign wraps it to save each GIF as frequently used, which needs more than a url
                    match: /(?=(\i)===\i\.\i\.GIF&&\i\?\(0,\i\.jsx\))/g,
                    replace: "$1===\"catgifs\"?$self.renderPicker(arguments[0].onSelectGIF):null,"
                }
            ]
        },
        {
            // The GIF context menu only gets the share link, pass the media along too
            find: 'navId:"gif-picker"',
            replacement: {
                match: /\{link:(\i)\.url/g,
                replace: "{gif:$1,link:$1.url"
            }
        }
    ],

    renderTab(Tab: ComponentType<TabProps>, activeView: string, onSelectGIF?: SelectGIF) {
        return onSelectGIF && (
            <Tab
                id="catgifs-picker-tab"
                key="catgifs-picker-tab"
                aria-controls="catgifs-picker-tab-panel"
                aria-selected={activeView === "catgifs"}
                isActive={activeView === "catgifs"}
                viewType="catgifs"
            >
                CatGIFs
            </Tab>
        );
    },

    renderPicker: (onSelectGIF: SelectGIF) => <ErrorBoundary noop><Picker onSelectGIF={onSelectGIF} /></ErrorBoundary>
});
