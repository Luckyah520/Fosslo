# Third-party components and services

## Bundled code

- [llama.cpp and ggml b13640](https://github.com/ggml-org/llama.cpp/releases/tag/b13640) provide native ARM64 inference. The companion archive contains 14 upstream binaries listed in [native.sha256](native.sha256). The upstream executable `llama-completion` is packaged as `libdigest.so`. See the [MIT license](assets/llama-license.txt).
- [Mozilla Firefox Translations](https://github.com/mozilla-firefox/firefox/tree/main/toolkit/components/translations/bergamot-translator) and [Bergamot](https://github.com/browsermt/bergamot-translator) provide the translation loader and WebAssembly engine. Mozilla translations-wasm v3.0, revision `1de4a085d3a7afb625c51a60aabb5ad298e4059f`. See the [source and download record](assets/bergamot-notice.txt) and [MPL 2.0](assets/bergamot-license.txt).
- [Marked 15.0.12](https://github.com/markedjs/marked) renders Markdown. See the [license and credits](assets/marked-license.txt).
- [DOMPurify 3.5.2](https://github.com/cure53/DOMPurify) sanitizes HTML. See the [Apache 2.0 license](assets/purify-license.txt).

## Optional downloads

- [Qwen2.5-1.5B-Instruct-GGUF](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/tree/91cad51170dc346986eccefdc2dd33a9da36ead9), Q4_K_M, Apache 2.0. The pinned file has 1,117,320,736 bytes and SHA-256 `6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e`.
- [Mozilla Translations](https://github.com/mozilla/translations) language packs are downloaded separately. [languages.json](localmt/languages.json) records the file locations, sizes and hashes. Consult each upstream model for its terms.

## Online content

Fosslo uses public GitHub content, [EvanLi/Github-Ranking](https://github.com/EvanLi/Github-Ranking) and public activity data via [ClickHouse](https://play.clickhouse.com/). Repository content and trademarks belong to their respective owners. GitHub API usage, translation requests and mirror downloads are subject to each service's terms. See [DISCLAIMER.md](DISCLAIMER.md).
