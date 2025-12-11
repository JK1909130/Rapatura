// ================================================================
// GameState.js
// Full ammo-aware game logic for UI to use.
// ================================================================

class GameState {
    constructor() {
        // CORE GAME
        this.hour = 1;
        this.maxHours = 24;

        // ACTORS
        this.player = null;
        this.hand = null;

        // WORLD
        this.locations = [];
        this.currentLocation = null;

        // UI STATE
        this.screen = "mainMenu";
        this.resultMessage = "";
        this.turn = "player";

        // AMMO POOLS (LOOSE ROUNDS)
        this.lightAmmo = 0;
        this.heavyAmmo = 0;
        this.shellAmmo = 0;

        // RNG
        this.rng = () => Math.random();

        // Loot description for UI
        this.lootResults = [];

        // weapon replacement info (used by UI)
        this.pendingWeapon = null;
    }

    // ================================================================
    // NEW GAME
    // ================================================================
    startNewGame(playerName = "zero") {
        this.player = new Player(playerName);
        GLOBAL_PLAYER = this.player;

        this.player.melee = new Melee("Kitchen Knife", 25);
        this.player.main_hand = null;
        this.player.off_hand = null;

        this.hand = new Hand(0);

        // locations are just metadata: name + tier
        this.locations = [
            this.makeLocation("Abandoned Civilian House", 1),
            this.makeLocation("Picnic Camp", 2),
            this.makeLocation("Gas Station", 3),
            this.makeLocation("Hospital", 4),
            this.makeLocation("Abandoned Troop Camp", 5),
            this.makeLocation("Top Secret Facility", 6)
        ];

        // Reset ammo
        this.lightAmmo = 0;
        this.heavyAmmo = 0;
        this.shellAmmo = 0;

        this.hour = 1;
        this.screen = "mainMenu";
        this.resultMessage = "";
        this.pendingWeapon = null;
    }
    checkPlayerAlive() { //check vitality
    if (this.player.health <= 0) {
        this.screen = "gameOver";
        this.resultMessage = "You died.";
        return false;
    }
    return true;
}

    // ================================================================
    // LOCATION METADATA
    // ================================================================
    makeLocation(name, tier) {
        return {
            name,
            tier,
            enemies: [], // filled fresh each visit
            loot: []     // filled fresh each visit
        };
    }

    // ================================================================
    // GENERATE ENEMIES + LOOT FOR A VISIT
    // ================================================================
    generateLocationContent(loc) {
        const tier = loc.tier;

        // reset each visit
        loc.enemies = [];
        loc.loot = [];

        // ----------------------------
        // ENEMIES
        // ----------------------------
        let enemyCount = Math.floor(this.rng() * 4); // 0–3
        for (let i = 0; i < enemyCount; i++) {
            let e = new Enemy();
            e.health = 50 + tier * 20;
            // assume Enemy already has a weapon; just scale damage
            if (e.weapon) {
                e.weapon.damage = 5 + tier * 2;
            }
            loc.enemies.push(e);
        }

        // ----------------------------
        // FOOD & WATER (always >= 2)
        // ----------------------------
        let foodCount = 2 + Math.floor(this.rng() * (tier + 1));
        let drinkCount = 2 + Math.floor(this.rng() * (tier + 1));

        for (let i = 0; i < foodCount; i++)
            loc.loot.push(new Food("Ration", 15));

        for (let i = 0; i < drinkCount; i++)
            loc.loot.push(new Drink("Bottled Water", 20));

        // ----------------------------
        // HEALING & CURE
        // ----------------------------
        let medkitChance = 0.10 + (tier * 0.05);
        if (this.rng() < medkitChance)
            loc.loot.push(new Healing("Medkit", 25));

        let cureChance = tier * 0.10;
        if (tier >= 4) cureChance += 0.20; // more cures high tier
        if (this.rng() < cureChance)
            loc.loot.push(new Cure("Vaccine", 30));

        // ----------------------------
        // AMMO (tiers 3–6)
        // ----------------------------
        if (tier >= 3) {
            let ammoCount = Math.floor(this.rng() * (tier + 2));
            for (let i = 0; i < ammoCount; i++) {
                loc.loot.push("LIGHT_AMMO");
                loc.loot.push("HEAVY_AMMO");
                loc.loot.push("SHELL_AMMO");
            }
        }

        // ----------------------------
        // WEAPON DROPS — STRICTLY ONE MAX
        // ----------------------------
        let weapon = null;

        let weaponChance =
            tier <= 3 ? 0.30 :
            tier === 4 ? 0.60 :
            tier === 5 ? 0.75 :
            0.90; // tier 6 highest

        if (this.rng() < weaponChance) {
            weapon = (tier <= 3)
                ? this.randomTier1Weapon()
                : this.randomTier2Weapon();

            loc.loot.push(weapon);
        }
    }

    // ================================================================
    // HOUR PROGRESSION
    // ================================================================
    nextHour() {
        if (this.hour >= this.maxHours) return;

        this.hour++;

        if (this.player.saturation <= 0 || this.player.hydration <= 0) {
            this.player.health -= 15;
            if (this.player.health <= 0) {
                this.screen = "gameOver";
                this.resultMessage = "You died from starvation/dehydration.";
                return;
            }
            if (!this.checkPlayerAlive()) return;

        }

        update_survival(this.player);

        if (this.hand.position >= this.player.position) {
            this.screen = "gameOver";
            this.resultMessage = "The Hand caught you.";
            return;
        }

        this.screen = "mainMenu";
    }

    // ================================================================
    // REST
    // ================================================================
    rest() {
        this.hand.position += this.hand.rest_velocity * 3600;

        this.player.saturationDrain = 10;
        this.player.hydrationDrain = 10;

        update_survival(this.player);

        if (this.hand.position >= this.player.position) {
            this.screen = "gameOver";
            this.resultMessage = "The Hand caught you while resting.";
            return;
        }

        this.nextHour();
    }

    // ================================================================
    // LOOT A LOCATION (NEW ENEMIES + NEW LOOT EACH VISIT)
    // ================================================================
    lootLocation(locationId) {
        let loc = this.locations[locationId];
        this.currentLocation = loc;

        // movement consequences
        this.player.position += this.player.velocity * 3600;
        this.hand.position += this.hand.velocity * 3600;

        if (this.hand.position >= this.player.position) {
            this.screen = "gameOver";
            this.resultMessage = "The Hand caught you on the way.";
            return;
        }
        
        this.player.saturationDrain = 20;
        this.player.hydrationDrain = 20;
        update_survival(this.player);

        // fresh enemies + loot for THIS visit
        this.generateLocationContent(loc);

        this.screen = "location";
    }

    // ================================================================
    // LOOT COLLECTION
    // ================================================================
    collectLoot() {
        if (!this.currentLocation) return;

        this.lootResults = [];
        let replacementTriggered = false;

        for (let item of this.currentLocation.loot) {

            // ----------------------------
            // AMMO
            // ----------------------------
            if (item === "LIGHT_AMMO") {
                this.lightAmmo++;
                this.lootResults.push("Light round");
                continue;
            }
            if (item === "HEAVY_AMMO") {
                this.heavyAmmo++;
                this.lootResults.push("Heavy round");
                continue;
            }
            if (item === "SHELL_AMMO") {
                this.shellAmmo++;
                this.lootResults.push("Shotgun shell");
                continue;
            }

            // ----------------------------
            // WEAPONS
            // ----------------------------
            if (
                item instanceof Revolver ||
                item instanceof Hand_gun ||
                item instanceof Rifle ||
                item instanceof Shotgun ||
                item instanceof DBarrel_Shotgun
            ) {
                this.lootResults.push(`${item.name} (weapon)`);

                // auto-equip if free slot
                if (!this.player.main_hand) {
                    this.player.main_hand = item;
                } else if (!this.player.off_hand) {
                    this.player.off_hand = item;
                } else {
                    // BOTH FULL → REPLACEMENT POPUP
                    this.pendingWeapon = {
                        newWeapon: item,
                        main: this.player.main_hand,
                        off: this.player.off_hand
                    };

                    this.screen = "weaponReplace";
                    replacementTriggered = true;
                    break; // stop processing more loot
                }

                continue;
            }

            // ----------------------------
            // NORMAL ITEMS
            // ----------------------------
            this.lootResults.push(item.name);
            this.player.bag.add(item);
        }

        // Clear loot for this visit, so re-searching same visit yields nothing
        this.currentLocation.loot = [];

        if (!replacementTriggered) {
            this.screen = "lootResult";
        }

        this.resultMessage =
            this.lootResults.length === 0
                ? "You found nothing."
                : "You found:";
    }

    // ================================================================
    // MAGAZINE LOADING
    // ================================================================
    loadMagazine(weapon) {
        if (!weapon || !weapon.mag) return false;

        let mag = weapon.mag;

        if (mag instanceof MagLight) {
            if (this.lightAmmo > 0 && mag.current_count < mag.max) {
                this.lightAmmo--;
                mag.load(new Light_rounds(10));
                return true;
            }
            return false;
        }

        if (mag instanceof MagHeavy) {
            if (this.heavyAmmo > 0 && mag.current_count < mag.max) {
                this.heavyAmmo--;
                mag.load(new Heavy_rounds(15));
                return true;
            }
            return false;
        }

        if (mag instanceof MagShell) {
            if (this.shellAmmo > 0 && mag.current_count < mag.max) {
                this.shellAmmo--;
                mag.load(new Shell(20));
                return true;
            }
            return false;
        }

        return false;
    }

    // ================================================================
    // CHAMBER LOADING (DIRECT)
    // ================================================================
    loadChamber(weapon) {
        if (weapon instanceof DBarrel_Shotgun) return false;

        if (weapon instanceof Gun) {
            if (weapon.mag instanceof MagLight && this.lightAmmo > 0) {
                this.lightAmmo--;
                weapon.load_to_chamber(new Light_rounds(10));
                return true;
            }
            if (weapon.mag instanceof MagHeavy && this.heavyAmmo > 0) {
                this.heavyAmmo--;
                weapon.load_to_chamber(new Heavy_rounds(15));
                return true;
            }
            if (weapon.mag instanceof MagShell && this.shellAmmo > 0) {
                this.shellAmmo--;
                weapon.load_to_chamber(new Shell(20));
                return true;
            }
        }
        return false;
    }

    // ================================================================
    // FIRING LOGIC (AMMO-AWARE)
    // ================================================================
    fireWeapon(weapon, barrel = 1) {
        if (!weapon) return { success: false, damage: 0 };

        // DOUBLE BARREL
        if (weapon instanceof DBarrel_Shotgun) {
            let round = weapon.use(barrel);
            if (!round) return { success: false, damage: 0 };

            return {
                success: true,
                damage: weapon.damage + round.damage_boost
            };
        }

        // STANDARD GUNS
        if (weapon instanceof Gun) {
            if (!weapon.chamber && weapon.mag && weapon.mag.cursor) {
                weapon.load_from_mag();
            }

            if (!weapon.chamber) {
                return { success: false, damage: 0 };
            }

            let round = weapon.use();
            let damage = weapon.damage + round.damage_boost;

            return {
                success: true,
                damage
            };
        }

        // MELEE
        return {
            success: true,
            damage: weapon.damage
        };
    }

    // ================================================================
    // COMBAT SYSTEM
    // ================================================================
    startCombat(enemy) {
        this.combatEnemy = enemy;
        this.screen = "combat";
        this.turn = "player";
    }

    playerAttack(slot = "main") {
        let weapon =
            slot === "main" ? this.player.main_hand :
            slot === "off"  ? this.player.off_hand :
            this.player.melee;

        let shot = this.fireWeapon(weapon);

        if (shot.success) {
            this.combatEnemy.health -= shot.damage;
            if (this.combatEnemy.health <= 0) {
                this.screen = "combatResult";
                this.resultMessage = "Enemy defeated.";
                return;
            }
        }

        this.turn = "enemy";
    }

    enemyAttack() {
        let w = this.combatEnemy.weapon;
        let dmg = w ? w.damage : 1;

        this.player.health -= dmg;

        if (this.player.health <= 0) {
            this.screen = "gameOver";
            this.resultMessage = "You were killed in combat.";
            return;
        }
        if (!this.checkPlayerAlive()) return;


        this.turn = "player";
    }

    // =======================================================
    // FACTORY: Creates a fully-loaded magazine for any gun
    // =======================================================
    createFullMagazine(weaponType) {
        if (weaponType === "light") {
            let mag = new MagLight(6);
            for (let i = 0; i < mag.max; i++) mag.load(new Light_rounds(10));
            return mag;
        }
        if (weaponType === "heavy") {
            let mag = new MagHeavy(5);
            for (let i = 0; i < mag.max; i++) mag.load(new Heavy_rounds(15));
            return mag;
        }
        if (weaponType === "shell") {
            let mag = new MagShell(4);
            for (let i = 0; i < mag.max; i++) mag.load(new Shell(20));
            return mag;
        }
        return null;
    }

    // =======================================================
    // FACTORY: Fully prepares a gun (mag + chamber loaded)
    // =======================================================
    prepareWeapon(w) {
        if (w instanceof Revolver) {
            // your Revolver already sets up its cylinder in constructor
            return w;
        }

        if (w instanceof DBarrel_Shotgun) {
            // already spawns with shells loaded
            return w;
        }

        if (w instanceof Gun) {
            let magType =
                w instanceof Hand_gun ? "light" :
                w instanceof Rifle    ? "heavy" :
                w instanceof Shotgun  ? "shell" : null;

            if (!magType) return w;

            w.mag = this.createFullMagazine(magType);
            w.load_from_mag();

            return w;
        }

        return w;
    }

    // ================================================================
    // ITEM SMART USE
    // ================================================================
    useFood()      { return consume_item(this.player, Food); }
    useWater()     { return consume_item(this.player, Drink); }
    heal()         { return consume_item(this.player, Healing); }
    cureInfection(){ return consume_item(this.player, Cure); }

    isGameOver() {
        return this.screen === "gameOver";
    }

    // ================================================================
    // RANDOM WEAPON SPAWNERS (return prepared instances)
    // ================================================================
    randomTier1Weapon() {
        const choices = [
            () => new Revolver("Clot Pothyn", 40),
            () => new Hand_gun("Clog 17", 25),
            () => new Rifle("Car 98C", 70),
            () => new Shotgun("Jury", 50),
            () => new DBarrel_Shotgun("Shawn", 70)
        ];

        let w = choices[Math.floor(this.rng() * choices.length)]();
        return this.prepareWeapon(w);
    }

    randomTier2Weapon() {
        const choices = [
            () => new Revolver("Hand Cannon", 80),
            () => new Hand_gun("1191", 35),
            () => new Rifle("Outlaw", 140),
            () => new Shotgun("Judgement", 135),
            () => new DBarrel_Shotgun("Buckle-up", 200)
        ];

        let w = choices[Math.floor(this.rng() * choices.length)]();
        return this.prepareWeapon(w);
    }
}

//export { GameState };
