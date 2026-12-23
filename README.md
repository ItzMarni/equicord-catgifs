> [!IMPORTANT]
> This project is AI-generated with Codex/Claude. I cannot reliably review outside code contributions. Please open an issue for bugs or suggestions instead of opening a pull request.

# CatGIFs for Equicord and Vencord

Adds a CatGIFs tab to Discord's expression picker, next to GIFs, Stickers and Emoji. Works with both the old picker and the redesigned one.

- Click a GIF to send it, right click it to copy its link.
- Right click any GIF in Discord and pick **Upload to CatGIFs** to submit it for review.
- Turn on **Keep the picker open** in the plugin settings to send several in a row.

Uploading needs a CatGIFs account. Press **Connect** in the plugin settings and approve the code in your browser. Uploads need a desktop client (Discord, Equibop or Vesktop); the rest also works in web builds.

## Install

You need Git, Node.js 22 or newer and Corepack. Clone this next to an [Equicord](https://github.com/Equicord/Equicord) or [Vencord](https://github.com/Vendicated/Vencord) checkout that has its dependencies installed, then run:

```sh
./build.sh      # Linux and macOS
.\build.ps1     # Windows
```

This copies the plugin into `src/userplugins/catgifs` and builds the client. Set `CLIENT_DIR` if the checkout is not at `../Equicord`. On NixOS, `nix develop` provides the tools.

Then run `pnpm inject` in the checkout for Discord Desktop, or point Equibop or Vesktop at its `dist` folder, and restart the client.

## Credits

Made by [Marni](https://github.com/ItzMarni), with contributions from [aboveproof](https://github.com/aboveproof). Licensed under GPL-3.0-or-later.

Not affiliated with Discord, Vencord or Equicord.
