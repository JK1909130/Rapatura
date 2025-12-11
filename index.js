if (performance.getEntriesByType("navigation")[0].type === "reload") {
    window.location.href = "menu.html";
}

// =============================================================
// GLOBAL AUDIO
// =============================================================
const sndHover = new Audio("assets/hover.mp3");
const sndClick = new Audio("assets/click.mp3");
const sndAmbient = new Audio("assets/nOST.mp3");
let ambientStarted = false;

document.addEventListener("click", () => {
    if (!ambientStarted) {
        ambientStarted = true;
        sndAmbient.play().catch(()=>{});
    }
});

sndAmbient.loop = true;
sndAmbient.volume = 0.35;   // adjust if needed
function playAmbientMusic() {
    sndAmbient.volume = 0.35;
    sndAmbient.play().catch(() => {});
}

function stopAmbientMusic() {
    sndAmbient.pause();
    sndAmbient.currentTime = 0;
}

let gameState = null;
let currentLoadWeapon = null;


// ==============================================================
// GENERIC SCREEN SWITCH
// ==============================================================
function showScreen(id) {
    document.querySelectorAll(".screen").forEach(s => s.classList.add("hidden"));
    document.getElementById(id).classList.remove("hidden");
}

// ==============================================================
// MAIN UI UPDATE
// ==============================================================
function updateMainUI() {
    const p = gameState.player;
    const h = gameState.hand;

    document.getElementById("ui_hour").textContent = gameState.hour;
    document.getElementById("ui_hp").textContent = Math.floor(p.health);
    document.getElementById("ui_food").textContent = Math.floor(p.saturation);
    document.getElementById("ui_water").textContent = Math.floor(p.hydration);
    document.getElementById("ui_inf").textContent = Math.floor(p.illness);

    document.getElementById("ui_lightAmmo").textContent = gameState.lightAmmo;
    document.getElementById("ui_heavyAmmo").textContent = gameState.heavyAmmo;
    document.getElementById("ui_shellAmmo").textContent = gameState.shellAmmo;

    const dist = Math.max(0, Math.floor(p.position - h.position));
    document.getElementById("ui_distance").textContent = dist;
}

// ==============================================================
// BAR UPDATES
// ==============================================================
function updateBars() {
    const p = gameState.player;
    document.getElementById("bar_hp").style.width = Math.max(0, p.health) + "%";
    document.getElementById("bar_food").style.width = Math.max(0, p.saturation) + "%";
    document.getElementById("bar_water").style.width = Math.max(0, p.hydration) + "%";
    document.getElementById("bar_inf").style.width = Math.max(0, p.illness) + "%";
}

// ==============================================================
// WEAPON DESCRIPTION BLOCKS
// ==============================================================
function describeWeapon(weapon, nameId, chamberId, magId) {
    const nameEl = document.getElementById(nameId);
    const chamberEl = document.getElementById(chamberId);
    const magEl = document.getElementById(magId);

    if (!weapon) {
        nameEl.textContent = "Empty";
        chamberEl.textContent = "Chamber: -";
        magEl.textContent = "Mag: -";
        return;
    }

    nameEl.textContent = weapon.name;

    if (weapon instanceof DBarrel_Shotgun) {
        const c1 = weapon.chamber1 ? "Loaded" : "Empty";
        const c2 = weapon.chamber2 ? "Loaded" : "Empty";
        chamberEl.textContent = `Ch1: ${c1}, Ch2: ${c2}`;
        magEl.textContent = "Mag: N/A";
    } else if (weapon instanceof Gun) {
        const ch = weapon.chamber ? "Loaded" : "Empty";
        chamberEl.textContent = `Chamber: ${ch}`;
        magEl.textContent = weapon.mag ? `${weapon.mag.current_count}/${weapon.mag.max}` : "none";
    } else {
        chamberEl.textContent = "N/A";
        magEl.textContent = "N/A";
    }
}

// ==============================================================
// REST SCREEN UPDATE
// ==============================================================
function updateRestScreen() {
    const p = gameState.player;

    updateBars();
    describeWeapon(p.main_hand, "rest_w1_name", "rest_w1_chamber", "rest_w1_mag");
    describeWeapon(p.off_hand, "rest_w2_name", "rest_w2_chamber", "rest_w2_mag");

    document.getElementById("count_food").textContent = count_items(p.bag, Food);
    document.getElementById("count_water").textContent = count_items(p.bag, Drink);
    document.getElementById("count_heal").textContent = count_items(p.bag, Healing);
    document.getElementById("count_cure").textContent = count_items(p.bag, Cure);
}

// ==============================================================
// LOCATION SELECT LIST
// ==============================================================
function showLocationChoices() {
    const container = document.getElementById("ui_locationChoices");
    container.innerHTML = "";

    gameState.locations.forEach((loc, i) => {
        const btn = document.createElement("button");
        btn.textContent = loc.name;

        btn.onclick = () => {
            gameState.lootLocation(i);
            updateLocationScreen();
            showScreen("screen_location");
        };

        container.appendChild(btn);
    });
}

// ==============================================================
// LOCATION SCREEN UPDATE
// ==============================================================
function updateLocationScreen() {
    document.getElementById("ui_locName").textContent = gameState.currentLocation.name;
    document.getElementById("ui_locEnemies").textContent = gameState.currentLocation.enemies.length;
}

// ==============================================================
// COMBAT
// ==============================================================
function updateCombatUI() {
    document.getElementById("combat_playerHP").textContent = Math.floor(gameState.player.health);
    document.getElementById("combat_enemyHP").textContent = Math.floor(gameState.combatEnemy.health);
    document.getElementById("combat_turn").textContent = gameState.turn;
}

function startCombat() {
    //stopAmbientMusic();

    const enemies = gameState.currentLocation.enemies;
    if (!enemies.length) return;

    const enemy = enemies.shift();
    gameState.startCombat(enemy);

    updateCombatUI();
    showScreen("screen_combat");
}

function playerAttack(which) {
    gameState.playerAttack(which);

    if (gameState.screen === "combatResult") {
        document.getElementById("combatResultText").textContent = gameState.resultMessage;
        showScreen("screen_combatResult");
        return;
    }

    updateCombatUI();

    setTimeout(() => {
        gameState.enemyAttack();

        if (gameState.isGameOver()) {
            endGame(gameState.resultMessage);
            return;
        }

        if (gameState.screen === "combatResult") {
            document.getElementById("combatResultText").textContent = gameState.resultMessage;
            showScreen("screen_combatResult");
            return;
        }

        updateCombatUI();
    }, 500);
}

// ==============================================================
// LOOT RESULT / WEAPON REPLACEMENT
// ==============================================================
function showLootResult() {
    if (gameState.screen === "weaponReplace") {
        updateWeaponReplaceScreen();
        showScreen("screen_weaponReplace");
        return;
    }

    document.getElementById("lootResultText").textContent =
        gameState.lootResults.length ? "You found:" : "You found nothing.";

    const list = document.getElementById("lootResultList");
    list.innerHTML = "";

    gameState.lootResults.forEach(item => {
        const div = document.createElement("div");
        div.textContent = "• " + item;
        list.appendChild(div);
    });
}

// ==============================================================
// WEAPON REPLACE COMPARISON SCREEN
// ==============================================================
function updateWeaponReplaceScreen() {
    const pw = gameState.pendingWeapon;
    if (!pw) return;

    const newW = pw.newWeapon;

    // New weapon
    document.getElementById("wr_new_name").textContent = newW.name;
    document.getElementById("wr_new_dmg").textContent = newW.damage;

    // Main hand
    if (pw.main) {
        document.getElementById("wr_main_name").textContent = pw.main.name;
        document.getElementById("wr_main_dmg").textContent = pw.main.damage;
    } else {
        document.getElementById("wr_main_name").textContent = "Empty";
        document.getElementById("wr_main_dmg").textContent = "-";
    }

    // Off-hand
    if (pw.off) {
        document.getElementById("wr_off_name").textContent = pw.off.name;
        document.getElementById("wr_off_dmg").textContent = pw.off.damage;
    } else {
        document.getElementById("wr_off_name").textContent = "Empty";
        document.getElementById("wr_off_dmg").textContent = "-";
    }

    showScreen("screen_weaponReplace");
}

function updateWeaponLoadScreen() {
    const w = currentLoadWeapon;
    if (!w) return;

    // Weapon name
    document.getElementById("wl_weaponName").textContent = w.name;

    // ===============================
    // CHAMBER + MAG INFO
    // ===============================
    if (w instanceof DBarrel_Shotgun) {
        const c1 = w.chamber1 ? "Loaded" : "Empty";
        const c2 = w.chamber2 ? "Loaded" : "Empty";
        document.getElementById("wl_chamber").textContent = `Ch1: ${c1}, Ch2: ${c2}`;
        document.getElementById("wl_mag").textContent = "Mag: N/A";
    }
    else if (w instanceof Gun) {
        const ch = w.chamber ? "Loaded" : "Empty";
        document.getElementById("wl_chamber").textContent = `Chamber: ${ch}`;

        if (w.mag) {
            document.getElementById("wl_mag").textContent =
                `Mag: ${w.mag.current_count}/${w.mag.max}`;
        } else {
            document.getElementById("wl_mag").textContent = "Mag: none";
        }
    }
    else {
        document.getElementById("wl_chamber").textContent = "Chamber: N/A";
        document.getElementById("wl_mag").textContent = "Mag: N/A";
    }

    // ===============================
    // AMMO BUTTONS
    // ===============================
    const container = document.getElementById("wl_ammoButtons");
    container.innerHTML = "";

    function makeAmmoBlock(label, count, onClick) {
        const block = document.createElement("div");
        block.className = "ammo-block";

        const btn = document.createElement("button");
        btn.textContent = label;
        btn.onclick = () => {
            onClick();
            updateWeaponLoadScreen();
            updateRestScreen();
            updateMainUI();
        };

        const cDiv = document.createElement("div");
        cDiv.className = "ammo-count";
        cDiv.textContent = count;

        block.appendChild(btn);
        block.appendChild(cDiv);
        container.appendChild(block);
    }

    // -------------------------------
    // LIGHT AMMO WEAPON (pistol, revolver)
    // -------------------------------
    if (w instanceof Gun && w.mag instanceof MagLight) {
        makeAmmoBlock("L", gameState.lightAmmo, () => {
            gameState.loadMagazine(w);
        });
    }

    // -------------------------------
    // HEAVY AMMO WEAPON (rifle)
    // -------------------------------
    if (w instanceof Gun && w.mag instanceof MagHeavy) {
        makeAmmoBlock("H", gameState.heavyAmmo, () => {
            gameState.loadMagazine(w);
        });
    }

    // -------------------------------
    // SHELL WEAPON (shotgun OR double-barrel)
    // -------------------------------
    if ((w instanceof Gun && w.mag instanceof MagShell) || (w instanceof DBarrel_Shotgun)) {
        makeAmmoBlock("S", gameState.shellAmmo, () => {
            // Shotgun magazine load
            if (w instanceof Gun && w.mag instanceof MagShell) {
                gameState.loadMagazine(w);
            }
            // Double-barrel load
            else if (w instanceof DBarrel_Shotgun) {
                if (gameState.shellAmmo > 0) {
                    if (!w.chamber1) {
                        w.chamber1 = new Shell(20);
                        gameState.shellAmmo--;
                    } else if (!w.chamber2) {
                        w.chamber2 = new Shell(20);
                        gameState.shellAmmo--;
                    }
                }
            }
        });
    }

    // ===============================
    // Loose ammo label
    // ===============================
    let loose = "-";

    if (w instanceof Gun && w.mag instanceof MagLight) loose = gameState.lightAmmo;
    else if (w instanceof Gun && w.mag instanceof MagHeavy) loose = gameState.heavyAmmo;
    else if ((w instanceof Gun && w.mag instanceof MagShell) || (w instanceof DBarrel_Shotgun))
        loose = gameState.shellAmmo;

    document.getElementById("wl_loose").textContent = "Loose ammo: " + loose;
}

// ==============================================================
// WEAPON LOAD
// ==============================================================
function openWeaponLoad(weapon) {
    if (!weapon) return;
    currentLoadWeapon = weapon;
    updateWeaponLoadScreen();
    showScreen("screen_weaponLoad");
}

// (unchanged load screen code)...

// ==============================================================
// END GAME
// ==============================================================
function endGame(text) {
    document.getElementById("ui_gameOverText").textContent = text;
    showScreen("screen_gameOver");
}

function restartGame() {
    gameState = new GameState();
    gameState.startNewGame("Player");

    updateMainUI();
    showScreen("screen_mainMenu");
}
// =============================================================
// UNIVERSAL BUTTON SOUND HANDLER — WORKS FOR ALL BUTTONS
// =============================================================

// Hover sound + hover glow
document.addEventListener("mouseover", e => {
    if (e.target.tagName === "BUTTON") {
        sndHover.currentTime = 0;
        sndHover.play();
        e.target.classList.add("hover-glow");
    }
});

// Remove glow when leaving button
document.addEventListener("mouseout", e => {
    if (e.target.tagName === "BUTTON") {
        e.target.classList.remove("hover-glow");
    }
});

// Click sound
document.addEventListener("click", e => {
    if (e.target.tagName === "BUTTON") {
        sndClick.currentTime = 0;
        sndClick.play();
    }
});

// ==============================================================
// INIT + BUTTON HOOKS
// ==============================================================
window.addEventListener("load", () => {
    playAmbientMusic();
    gameState = new GameState();
    gameState.startNewGame("Player");

    updateMainUI();
    updateRestScreen();
    showScreen("screen_mainMenu");
    document.getElementById("btn_restart").onclick = () => {
    window.location.href = "menu.html";
};
    // main menu
    document.getElementById("btn_loot").onclick = () => {
        showLocationChoices();
        showScreen("screen_locationSelect");
    };

    document.getElementById("btn_rest").onclick = () => {
        updateRestScreen();
        showScreen("screen_rest");
    };

    // location select
    document.getElementById("btn_locBack").onclick = () => showScreen("screen_mainMenu");

    // location actions
    document.getElementById("btn_locCombat").onclick = startCombat;

    document.getElementById("btn_locSearch").onclick = () => {
        gameState.collectLoot();
        showLootResult();
        showScreen("screen_lootResult");
    };

    document.getElementById("btn_locReturn").onclick = () => {
        gameState.nextHour();
        updateMainUI();
        showScreen("screen_mainMenu");
    };

    // combat buttons
    document.getElementById("btn_attackMain").onclick = () => playerAttack("main");
    document.getElementById("btn_attackOff").onclick = () => playerAttack("off");
    document.getElementById("btn_attackMelee").onclick = () => playerAttack("melee");

    document.getElementById("btn_reloadMain").onclick = () => {
        if (gameState.player.main_hand) gameState.loadMagazine(gameState.player.main_hand);
        updateCombatUI(); updateRestScreen(); updateMainUI();
    };

    document.getElementById("btn_reloadOff").onclick = () => {
        if (gameState.player.off_hand) gameState.loadMagazine(gameState.player.off_hand);
        updateCombatUI(); updateRestScreen(); updateMainUI();
    };

    document.getElementById("btn_combatReturn").onclick = () => {
        gameState.screen = "location";
        updateLocationScreen();
        showScreen("screen_location");
    };

    // loot return
    document.getElementById("btn_lootReturn").onclick = () => {

        if (gameState.screen === "weaponReplace") {
            updateWeaponReplaceScreen();
            showScreen("screen_weaponReplace");
            return;
        }

        gameState.nextHour();
        updateMainUI();
        showScreen("screen_mainMenu");
    };

    // rest & item use
    document.getElementById("btn_eatFood").onclick = () => { gameState.useFood(); updateRestScreen(); updateMainUI(); };
    document.getElementById("btn_drinkWater").onclick = () => { gameState.useWater(); updateRestScreen(); updateMainUI(); };
    document.getElementById("btn_heal").onclick = () => { gameState.heal(); updateRestScreen(); updateMainUI(); };
    document.getElementById("btn_cure").onclick = () => { gameState.cureInfection(); updateRestScreen(); updateMainUI(); };

    document.getElementById("btn_restFinish").onclick = () => {
        gameState.rest();
        updateMainUI();
        showScreen("screen_mainMenu");
    };

   

    // weapon load screen clickables
    document.getElementById("rest_weapon1").onclick =
        () => openWeaponLoad(gameState.player.main_hand);

    document.getElementById("rest_weapon2").onclick =
        () => openWeaponLoad(gameState.player.off_hand);

    document.getElementById("btn_wl_back").onclick = () => {
        currentLoadWeapon = null;
        updateRestScreen();
        showScreen("screen_rest");
    };

// =============================================================
// WEAPON REPLACEMENT BUTTONS (FINAL WORKING VERSION)
// =============================================================
document.getElementById("btn_wr_main").onclick = () => {
    const pw = gameState.pendingWeapon;
    if (!pw) return;

    gameState.player.main_hand = pw.newWeapon;
    gameState.pendingWeapon = null;
    pendingWeapon = null;

    updateRestScreen();
    updateMainUI();
    showScreen("screen_mainMenu");
};

document.getElementById("btn_wr_off").onclick = () => {
    const pw = gameState.pendingWeapon;
    if (!pw) return;

    gameState.player.off_hand = pw.newWeapon;
    gameState.pendingWeapon = null;
    pendingWeapon = null;

    updateRestScreen();
    updateMainUI();
    showScreen("screen_mainMenu");
};


document.getElementById("btn_wr_cancel").onclick = () => {
    gameState.pendingWeapon = null;
    showScreen("screen_mainMenu");
};


    // ==============================================================

});
