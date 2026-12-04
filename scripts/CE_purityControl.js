(() => {
    // ===== 控制變數初始化 =====
    V.purity =
        (typeof V.purity === "number" && !isNaN(V.purity)) ? V.purity : 1000;

    V.CE_purityControl =
        (typeof V.CE_purityControl === "boolean") ? V.CE_purityControl : false;

    V.CE_purityMax =
        (typeof V.CE_purityMax === "number" && !isNaN(V.CE_purityMax))
            ? V.CE_purityMax
            : 1000;

    V.CE_purityMin =
        (typeof V.CE_purityMin === "number" && !isNaN(V.CE_purityMin))
            ? V.CE_purityMin
            : 0;

    V.CE_purityAddMultiplier =
        (typeof V.CE_purityAddMultiplier === "number"
            && !isNaN(V.CE_purityAddMultiplier)
            && V.CE_purityAddMultiplier > 0)
            ? V.CE_purityAddMultiplier
            : 1;

    V.CE_puritySubMultiplier =
        (typeof V.CE_puritySubMultiplier === "number"
            && !isNaN(V.CE_puritySubMultiplier)
            && V.CE_puritySubMultiplier > 0)
            ? V.CE_puritySubMultiplier
            : 1;
})();

// ===== 統一處理函數 =====
function CE_purityHandler(amount) {
    if (isNaN(amount)) return;
   
    console.log(`[Cheat Extended][CE_purityHandler] 傳入 amount = ${amount}`);
    
    // ===== 控制變數檢測 =====
    V.purity = (typeof V.purity === "number" && !isNaN(V.purity)) ? V.purity : 1000;
    V.CE_purityControl = (typeof V.CE_purityControl === "boolean") ? V.CE_purityControl : false;
    V.CE_purityMax = (typeof V.CE_purityMax === "number" && !isNaN(V.CE_purityMax)) ? V.CE_purityMax : 1000;
    V.CE_purityMin = (typeof V.CE_purityMin === "number" && !isNaN(V.CE_purityMin)) ? V.CE_purityMin : 0;
    V.CE_purityAddMultiplier = (typeof V.CE_purityAddMultiplier === "number" && !isNaN(V.CE_purityAddMultiplier) && V.CE_purityAddMultiplier > 0) ? V.CE_purityAddMultiplier : 1;
    V.CE_puritySubMultiplier = (typeof V.CE_puritySubMultiplier === "number" && !isNaN(V.CE_puritySubMultiplier) && V.CE_puritySubMultiplier > 0) ? V.CE_puritySubMultiplier : 1;
        
    // 根據增減使用不同倍率
    if (amount > 0) {
        amount *= V.CE_purityAddMultiplier ?? 1;
    } else if (amount < 0) {
        amount *= V.CE_puritySubMultiplier ?? 1;
    } else return;
    
    amount = Math.round(amount);
    
    console.log(`[Cheat Extended][CE_purityHandler] 輸出 amount = ${amount}`);
    
    const mod = Object.values(V.worn).reduce((prev, item) => {
        if (item.type.includes("holy")) return prev + 1;
        return prev;
    }, 1);

    V.purity = Math.clamp(V.purity + amount * mod, V.CE_purityMin, V.CE_purityMax);

    console.log(`[Cheat Extended] ✨ Purity hook, ${amount > 0 ? '增加' : '減少'}: ${Math.abs(amount * mod)}, 當前純潔: ${V.purity}`);
}

// ===== Hook purity 宏（減少） =====
CE_MacroHook.hookMacroOverride("purity", {
    cheatVar: "CE_purityControl",
    modifyFunc(args) {
        const amount = Number(args[0]);
        if (Number.isNaN(amount)) return true;

        CE_purityHandler(amount);

        return true; // ⭐ 返回 true 不執行原macro邏輯
    },
    logFunc(name, args) {
        console.log(`[Cheat Extended] ✨ 宏 ${name} 被攔截，傳入參數:`, args);
    }
});



// ===== 包裝 statChange.purity（增加） =====
const originalPurity = statChange.purity;
statChange.purity = function(amount) {
    if (!V.CE_purityControl || isNaN(amount)) {
        console.log(`[Cheat Extended] ⚠️ statChange.purity 呼叫，但控制未開啟或參數無效，amount:`, amount);
        return originalPurity.call(this, amount);
    }

    console.log(`[Cheat Extended] ✨ statChange.purity Hook 執行, 傳入參數: ${amount}`);
    CE_purityHandler(amount);
};

// ===== 滿純潔神魔轉化 =====
// 保留原有神魔轉化，直到天使轉化點數達到最終門檻。
registerCE_genericTimeEvent("onDay", "CE_純潔永駐神魔轉化", () => {
    if (!V.CE_purityControl) return;
    if (!V.settings?.transformDivineEnabled) return;
    if (V.purity < 1000) return;
    if (!(V.angelbuild >= 50)) return;
    if (!(V.fallenangel >= 2 || V.demon >= 1)) return;

    // 記錄轉化前的狀態，交由原版 Widget 完成轉化。
    const wasDemon = V.demon >= 1;
    const restoreVirginity = V.player.virginity.vaginal !== true;
    Wikifier.wikifyEval("<<angelTransform>>");
    if (V.angel !== 6) return;

    // 僅恢復指定狀態，保留歷史紀錄。
    V.player.virginity.vaginal = true;
    let message = wasDemon
        ? "你體內的惡魔之力逐漸被純潔所淨化，神聖的光環與羽翼顯現，你成為了天使。"
        : "你感受到一股神聖的力量流遍全身，墮天的痕跡逐漸消散，你再次成為了天使。";
    if (restoreVirginity) {
        message += "在神聖力量的洗禮下，你失去的童貞也得以恢復。";
    }

    // 等待當前畫面更新，顯示一次性提示。
    const text = maplebirch.tool.text;
    const key = "CE:purityTransformMessage";
    text.add(key, tools => {
        tools.text(message, "green");
    });
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            try {
                const passage = document.querySelector("#passages .passage:last-child");
                const target = passage?.querySelector("#passage-content") || passage;
                if (!target) return;
                const container = document.createElement("div");
                container.style.display = "block";
                container.style.marginBottom = "0.5em";
                container.append(text.renderFragment(key));
                target.prepend(container);
            } finally {
                text.delete(key);
            }
        });
    });
    console.log("[Cheat Extended][PurityControl] 神魔轉化為天使");
});
