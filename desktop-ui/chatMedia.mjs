import { scriptTextMap } from './uiText.mjs';
import { chatMediaViewer } from './chatMediaViewer.mjs';

export const chatMediaView = () => String.raw`
        const chatMediaText = ${scriptTextMap('mobile_media_')};
        ${chatMediaViewer()}
        const chatMediaRequests = new Map();
        const chatImageRequests = new Map();
        let chatMediaSequence = 0;
        let chatWorkspace = '';
        const imageDataURL = /^data:image\/(?:png|jpe?g|gif|webp|bmp|x-icon|avif);base64,[A-Za-z0-9+/=\s]+$/i;
        const imagePath = /\.(?:png|jpe?g|gif|webp|bmp|ico|avif)(?:[?#].*)?$/i;
        const chatImageObserver = typeof IntersectionObserver === 'function' ? new IntersectionObserver(records => {
            for (const {target, isIntersecting} of records) {
                if (!target.isConnected || isIntersecting) chatImageObserver.unobserve(target);
                if (target.isConnected && isIntersecting && !target.hasAttribute('src')) hydrateChatImage(target);
            }
        }, { rootMargin: '200px' }) : null;

        function requestChatMedia(path, operation, page = 0, workspace = chatWorkspace) {
            const value = String(++chatMediaSequence);
            return new Promise(resolve => {
                const timer = setTimeout(() => {
                    chatMediaRequests.delete(value);
                    resolve({ ok: false, detail: chatMediaText.request_timeout });
                }, operation.includes('pdf') || operation.startsWith('share_') ? 120000 : 30000);
                chatMediaRequests.set(value, {
                    chunks: [],
                    finish: message => { clearTimeout(timer); resolve(message); },
                });
                sendToBridge({ action: 'chat_media', path, operation, page, value, workspace });
            });
        }

        function receiveChatMedia(message) {
            const request = chatMediaRequests.get(message.value);
            if (!request) return;
            if (message.type === 'chat_media_chunk') {
                request.chunks.push(message.data);
                return;
            }
            chatMediaRequests.delete(message.value);
            request.finish({ ...message, data: message.data || request.chunks.join('') });
        }

        function loadChatImage(path) {
            const key = JSON.stringify([chatWorkspace, path]);
            let request = chatImageRequests.get(key);
            if (!request) {
                request = requestChatMedia(path, 'image').then(message => {
                    if (!message.ok) chatImageRequests.delete(key);
                    return message?.data || '';
                });
                chatImageRequests.set(key, request);
                if (chatImageRequests.size > 18) chatImageRequests.delete(chatImageRequests.keys().next().value);
            }
            return request;
        }

        function extractChatImages(text, markdown = false) {
            const images = new Set();
            const remember = (source, match) => {
                source = source.trim();
                if (imageDataURL.test(source) || /^https:\/\//i.test(source) ||
                    (!/^[a-z][a-z0-9+.-]*:/i.test(source) && !source.startsWith('//') && imagePath.test(source))) {
                    images.add(source);
                    return '';
                }
                return match;
            };
            let plain = (text || '').replace(/\[(?:ImageBase64|Attached Image):\s*([^\]]+)\]/g, (match, source) =>
                source.trim() === '<data_transmitted>' ? '' : remember(source, match));
            if (markdown) plain = plain.replace(/!\[[^\]]*\]\((<?[^)\n]+>?)\)/g, (match, source) =>
                remember(source.replace(/^<|>$/g, ''), match));
            return { text: plain, images: [...images] };
        }

        function attachChatImage(image, source) {
            if (!source) return;
            bindChatMediaViewer(image, () => openChatViewer(1, 0, () => image.currentSrc || image.src ||
                (image.chatAssetPath ? loadChatImage(image.chatAssetPath) : '')));
            if (imageDataURL.test(source) || /^https:\/\//i.test(source)) {
                image.src = source;
            } else if (!/^[a-z][a-z0-9+.-]*:/i.test(source) && !source.startsWith('//')) {
                image.chatAssetPath = source;
                if (chatImageObserver) chatImageObserver.observe(image);
                else hydrateChatImage(image);
            }
        }

        function hydrateChatImage(image) {
            loadChatImage(image.chatAssetPath).then(data => {
                if (!image.isConnected || image.hasAttribute('src')) return;
                if (data) image.src = data;
                else image.onerror?.();
            });
        }

        function appendChatImages(parent, sources, attachment = false) {
            const seen = new Set(Array.from(parent.querySelectorAll('img[data-chat-image]'), image => image.chatSource));
            for (const source of sources) {
                if (!source || seen.has(source)) continue;
                const image = document.createElement('img');
                image.className = 'chat-media-image';
                image.alt = chatMediaText.image;
                image.loading = 'lazy';
                image.dataset.chatImage = '';
                image.chatSource = source;
                if (attachment) image.onerror = () => image.replaceWith('&' + source);
                parent.appendChild(image);
                attachChatImage(image, source);
                seen.add(source);
            }
        }

        function resolveMarkdownImages(body) {
            for (const image of body.querySelectorAll('img[src]')) {
                const source = image.getAttribute('src');
                if (!source) continue;
                image.classList.add('chat-media-image');
                image.dataset.chatImage = '';
                image.chatSource = source;
                image.loading = 'lazy';
                if (!image.alt) image.alt = chatMediaText.image;
                image.removeAttribute('src');
                attachChatImage(image, source);
            }
            for (const link of body.querySelectorAll('a[href]')) {
                const path = link.getAttribute('href');
                if (path && !/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(path) && /\.pdf$/i.test(path)) {
                    attachChatPDF(body, path);
                }
            }
        }

        function extractChatAttachments(text, pdfOnly = false) {
            const paths = new Set();
            const canPreview = path => {
                if (/^https:\/\//i.test(path)) return !pdfOnly && imagePath.test(path);
                return !/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(path) && (/\.pdf$/i.test(path) || !pdfOnly && imagePath.test(path));
            };
            const content = text.replace(/(^|\s)&((?:\\ |\S)+)/g, (reference, space, rawPath) => {
                if (rawPath.startsWith('&')) return reference;
                const path = rawPath.replace(/\\ /g, ' ');
                const file = canPreview(path) ? path : path.replace(/[,.:;!?)\]}]+$/, '');
                if (!canPreview(file)) return reference;

                paths.add(file);
                return (/[\r\n]/.test(space) ? space : '') + path.slice(file.length);
            });
            return { text: content.trim() ? content : '', paths };
        }

        function attachChatPDF(parent, path, workspace = chatWorkspace, operation = "pdf", share = false) {
            if (!path) return;
            const exists = Array.from(parent.querySelectorAll('[data-chat-pdf]')).some(node => node.dataset.chatPdf === path);
            if (exists) return;
            const wrapper = document.createElement('div');
            wrapper.className = 'chat-pdf';
            wrapper.dataset.chatPdf = path;
            wrapper.setAttribute('aria-label', formatMobileText(chatMediaText.open_pdf, { file: path.split('/').pop() }));
            const pages = activityText(wrapper, '');
            pages.className = 'chat-pdf-pages';
            parent.appendChild(wrapper);
            let started = false;

            async function requestPDFPage(index) {
                const page = await requestChatMedia(path, operation, index, workspace);
                if (!page.nativeFailed && (!page.ok || imageDataURL.test(page.data || ''))) return page;
                const restored = await requestChatMedia(path, operation + '_recovery', index, workspace);
                return restored.ok ? restored : { ...restored, detail: [page.detail, restored.detail].filter(Boolean).join('\n') };
            }

            function addPDFRetry(parent, retry) {
                const button = activityText(parent, chatMediaText.retry, 'button');
                button.type = 'button';
                button.onclick = retry;
            }

            function showPDFError(parent, index, result, retry) {
                parent.replaceChildren();
                const error = activityText(parent, formatMobileText(chatMediaText.pdf_error, { page: index + 1 }));
                error.className = 'chat-pdf-error';
                const detail = result?.detail || (result?.ok ? chatMediaText.pdf_invalid_page : chatMediaText.pdf_unavailable);
                activityText(error, detail, 'p');
                addPDFRetry(error, retry);
            }

            async function start() {
                if (started) return;
                started = true;
                pages.textContent = chatMediaText.loading_pdf;
                const first = await requestPDFPage(0);
                if (!wrapper.isConnected) return;
                pages.replaceChildren();
                if (!first?.total || !imageDataURL.test(first.data || '')) {
                    showPDFError(pages, 0, first, () => { started = false; start(); });
                    return;
                }
                const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(items => {
                    for (const {target, isIntersecting} of items) {
                        if (!target.isConnected) { observer.unobserve(target); continue; }
                        if (!isIntersecting) continue;
                        observer.unobserve(target);
                        fillPage(target, Number(target.dataset.page));
                    }
                }, { rootMargin: '300px' }) : null;

                const renderable = index => {
                    const visible = pages.children[index]?.querySelector('img');
                    if (visible?.src) return visible.src;
                    return requestPDFPage(index).then(result => imageDataURL.test(result.data || '') ? result.data : '');
                };
                let warning;
                async function fillPage(page, index, existing = null) {
                    page.textContent = chatMediaText.loading_pdf;
                    const image = existing || await requestPDFPage(index);
                    if (!page.isConnected) return;
                    page.replaceChildren();
                    if (!imageDataURL.test(image?.data || '')) {
                        showPDFError(page, index, image, () => fillPage(page, index));
                        return;
                    }
                    const picture = document.createElement('img');
                    picture.className = 'chat-media-image chat-pdf-image';
                    picture.alt = formatMobileText(chatMediaText.pdf_page, { page: index + 1, total: first.total });
                    picture.width = image.width;
                    picture.height = image.height;
                    // The placeholder reserves space until the page arrives.
                    // Afterward the image sets the height, including mixed page sizes.
                    page.style.aspectRatio = '';
                    picture.onerror = () => showPDFError(page, index, { ok: true }, () => fillPage(page, index));
                    picture.src = image.data;
                    if (share) makeInlineMediaShareable(picture, path, operation === 'display_pdf' ? 'share_display' : 'share_pdf', workspace, index);
                    bindChatMediaViewer(picture, () => openChatViewer(first.total, index, renderable, true));
                    page.appendChild(picture);
                    if (!warning && (image.missingFonts || image.rendererDetail)) {
                        const message = image.missingFonts ? chatMediaText.pdf_missing_fonts : chatMediaText.pdf_basic_renderer;
                        warning = activityText(wrapper, message);
                        warning.className = 'chat-pdf-error';
                        if (image.rendererDetail) activityText(warning, image.rendererDetail, 'p');
                        addPDFRetry(warning, () => {
                            warning.remove();
                            warning = null;
                            fillPage(page, index);
                        });
                    }
                }

                for (let index = 0; index < first.total; index++) {
                    const page = activityText(pages, '', 'div');
                    page.dataset.page = index;
                    page.className = 'chat-pdf-page';
                    page.style.aspectRatio = first.width + ' / ' + first.height;
                    if (index === 0) fillPage(page, index, first);
                    else if (observer) observer.observe(page);
                    else await fillPage(page, index);
                }
            }
            if (typeof IntersectionObserver === 'function') {
                pages.textContent = chatMediaText.loading_pdf;
                const observer = new IntersectionObserver(([entry]) => {
                    if (!wrapper.isConnected) { observer.disconnect(); return; }
                    if (!entry?.isIntersecting) return;
                    observer.disconnect();
                    start();
                }, { rootMargin: '120px' });
                observer.observe(wrapper);
            } else start();
        }

        async function shareInlineMedia(path, operation, workspace, index = 0) {
            const result = await requestChatMedia(path, operation, index, workspace);
            if (!result.ok) showNotice(chatMediaText.share_failed, true);
        }

        function makeInlineMediaShareable(image, path, operation, workspace, page = null) {
            const label = page === null ? chatMediaText.share_image : chatMediaText.share_pdf_options;
            image.tabIndex = 0;
            image.title = label;
            image.classList.add('chat-shareable-media');
            image.setAttribute('role', 'button');
            image.setAttribute('aria-label', image.alt + ' · ' + label);
            let sharing = false;
            image.onclick = async event => {
                event.stopPropagation();
                if (sharing) return;
                sharing = true;
                try {
                    await shareInlineMedia(path, operation, workspace, page ?? 0);
                } finally { sharing = false; }
            };
            image.onkeydown = event => {
                if (event.key === ' ' && !event.defaultPrevented) {
                    event.preventDefault();
                    image.click();
                }
            };
        }

        function appendMobileDisplay(parent, id, workspace) {
            if (id.endsWith('.pdf')) {
                attachChatPDF(parent, id, workspace, 'display_pdf', true);
                return;
            }
            if (Array.from(parent.querySelectorAll('[data-mobile-display]')).some(node => node.dataset.mobileDisplay === id)) return;
            const container = activityText(parent, '');
            container.dataset.mobileDisplay = id;
            const notice = activityText(container, chatMediaText.loading_image);
            requestChatMedia(id, 'display_image', 0, workspace).then(result => {
                if (!container.isConnected) return;
                if (!result.ok || !(imageDataURL.test(result.data || '') || /^data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+$/.test(result.data || ''))) {
                    notice.textContent = chatMediaText.image_failed;
                    return;
                }
                const image = document.createElement('img');
                image.className = 'chat-media-image';
                image.alt = chatMediaText.image;
                image.onload = () => notice.remove();
                image.onerror = () => {
                    notice.textContent = chatMediaText.image_failed;
                    image.remove();
                };
                image.src = result.data;
                makeInlineMediaShareable(image, id, 'share_display', workspace);
                bindChatMediaViewer(image, () => openChatViewer(1, 0, () => result.data, false,
                    () => shareInlineMedia(id, 'share_display', workspace)));
                container.appendChild(image);
            });
        }

        function toolPDFPath(name, output) {
            if (name === 'perform_research') {
                const [markdown, pdf] = output.split(/\r?\n/, 2);
                if (/^research[\\/][\p{L}\p{N}_-]+\.[0-9]+[\\/][\p{L}\p{N}_-]+\.md$/u.test(markdown)
                    && pdf === markdown.slice(0, -3) + '.pdf') return pdf;
                return '';
            }
            if (name === 'renderpdf') {
                return output.match(/^Successfully rendered PDF to (.+\.pdf) \(\d+ page\(s\),/mi)?.[1] || '';
            }
            if (name === 'read') {
                return output.match(/^PDF '(.+?\.pdf)' \(pages \d+-\d+ of \d+ rendered as PNG\):/mi)?.[1] || '';
            }
            return '';
        }
`;
