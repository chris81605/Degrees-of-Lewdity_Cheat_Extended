/* CE 地圖專用生命週期工具：不依賴功能註冊框架。 */
setup.CE_mapView = (id, render, disconnect = () => {}) => {
    let epoch = 0, timer, root;
    const frames = new Set();
    function clear() {
        epoch++;
        clearTimeout(timer); timer = undefined;
        for (const handle of frames) cancelAnimationFrame(handle);
        frames.clear();
        disconnect();
        root?.remove(); root = undefined;
    }
    function guard(callback, node = root) {
        const generation = epoch, state = V;
        return (...args) => {
            if (generation === epoch && V === state && node?.isConnected) callback(...args);
        };
    }
    function frame(callback) {
        const run = guard(callback);
        const handle = requestAnimationFrame(() => { frames.delete(handle); run(); });
        frames.add(handle);
        return handle;
    }
    function schedule() {
        clear();
        const generation = epoch, state = V;
        const handle = setTimeout(() => {
            if (timer === handle) timer = undefined;
            if (generation === epoch && V === state) render();
        }, 0);
        timer = handle;
    }
    // 每個地圖實例只管理自己的事件及 DOM。
    const namespace = `.CEMapView_${id.replace(/[^\w]/g, '_')}`;
    $(document).off(namespace)
        .on(':passagestart' + namespace, clear)
        .on(':passagedisplay' + namespace, schedule);
    Save.onLoad.add(clear);
    schedule();
    return {
        clear, frame, guard,
        cancelFrame(handle) { cancelAnimationFrame(handle); frames.delete(handle); },
        own(node) { root = node; }
    };
};

/* 探索地圖共用顯示寬度：外框填滿 Passage，內容保留原生尺寸與水平捲動。 */
(() => {
    const STYLE_ID = "ce-map-width-unified";
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
        #ce-maze-map-gui,
        #ce-catacombs-map-gui,
        #sewers-map-gui,
        #beach-cave-map-gui,
        #ce-sea-map-gui,
        #forest-map-gui,
        #farm-road-map-gui,
        #moor-map-gui {
            width: 100%;
            max-width: 100%;
            min-width: 0;
            box-sizing: border-box;
        }
        #ce-maze-map-gui .ce-maze-map-scroll,
        #ce-catacombs-map-gui .ce-catacombs-map-scroll,
        #sewers-map-gui .sewers-map-scroll,
        #beach-cave-map-gui .sewers-map-scroll,
        #ce-sea-map-gui .sea-scroll,
        #forest-map-gui .forest-map,
        #farm-road-map-gui .farm-road-map,
        #moor-map-gui .farm-road-map {
            width: 100%;
            max-width: 100%;
            min-width: 0;
            box-sizing: border-box;
        }
        /* SVG 的寬度只決定節點佈局；背景由整個捲動視窗繪製。 */
        #ce-maze-map-gui .ce-maze-map-scroll {
            background: #111b23;
            border-radius: 6px;
        }
    `;
    document.head.appendChild(style);
})();

/* 探索地圖共用展開控制：只改變可視範圍，不縮放地圖內容。 */
(() => {
    const expanded = Object.create(null);
    const STYLE_ID = "ce-map-expand-style";
    if (!document.getElementById(STYLE_ID)) {
        const style = document.createElement("style");
        style.id = STYLE_ID;
        style.textContent = `
            .ce-map-expand-button {
                display: inline-flex; align-items: center; justify-content: center;
                flex-shrink: 0; gap: 4px; min-height: 26px; padding: 2px 8px;
                border: 1px solid #718c9e; border-radius: 5px;
                background: #263b49; color: #d9ecf7;
                font: 12px sans-serif; cursor: pointer;
            }
            .ce-map-expand-button:focus-visible { outline: 2px solid #a3d7f4; outline-offset: 2px; }
            .ce-map-expand-viewport { max-height: 240px; overflow: auto; overscroll-behavior: contain; }
            .ce-map-expand-viewport.ce-map-expanded { max-height: 75vh; max-height: 75dvh; }
        `;
        document.head.appendChild(style);
    }

    /**
     * 將展開按鈕加入地圖標題；同一張地圖切換 Passage 後沿用展開狀態。
     * @param {string} id 地圖容器 ID
     * @param {HTMLElement} header 標題列
     * @param {HTMLElement} viewport 地圖捲動區
     * @param {Function} [onExpand] 容器高度切換後重新定位目前位置（不重新渲染）
     */
    setup.CE_mapExpand = (id, header, viewport, onExpand) => {
        viewport.classList.add("ce-map-expand-viewport");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "ce-map-expand-button";
        button.setAttribute("aria-controls", id);
        button.title = "切換探索地圖的顯示高度";

        const update = () => {
            const isExpanded = !!expanded[id];
            viewport.classList.toggle("ce-map-expanded", isExpanded);
            // 地圖本身可能設定行內 max-height；直接更新元素樣式，避免類別規則被覆蓋。
            viewport.style.maxHeight = isExpanded ? "75dvh" : "240px";
            button.textContent = isExpanded ? "⊟ 收合" : "⊞ 展開";
            button.setAttribute("aria-expanded", String(isExpanded));
        };
        update();
        button.addEventListener("click", () => {
            expanded[id] = !expanded[id];
            update();
            // 展開與收合都會改變可視區域，兩種情況都必須重新定位目前房間。
            // 等待瀏覽器套用新的容器高度，再以更新後的尺寸計算捲動位置。
            if (typeof onExpand === "function") {
                requestAnimationFrame(() => {
                    if (viewport.isConnected) onExpand();
                });
            }
        });
        header.appendChild(button);
        return button;
    };
})();
