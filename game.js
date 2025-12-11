// ================================================================
// GLOBAL REGISTRY
// ================================================================
let ID_MAP = new Map();
let GLOBAL_PLAYER = null;

// ================================================================
// BASE ITEM
// ================================================================
class Item {
    static nextId = 1;

    constructor(name = "null", desc = "non") {
        this.id = Item.nextId++;
        this.name = name;
        this.description = desc;
        ID_MAP.set(this.id, this);
    }
}

// ================================================================
// BASIC ITEM TYPES
// ================================================================
class Healing extends Item {
    constructor(name, val) {
        super(name);
        this.heal_value = val;
    }
}
class Food extends Item {
    constructor(name, val) {
        super(name);
        this.sat_value = val;
    }
}
class Drink extends Item {
    constructor(name, val) {
        super(name);
        this.hyd_value = val;
    }
}
class Cure extends Item {
    constructor(name, val) {
        super(name);
        this.cure_value = val;
    }
}

// ================================================================
// WEAPONS
// ================================================================
class Weapon extends Item {
    constructor(name = "null", damage = 0) {
        super(name);
        this.damage = damage;
    }
}

// ================================================================
// AMMO TYPES
// ================================================================
class Light_rounds extends Item {
    constructor(boost = 0) {
        super("LightRounds");
        this.damage_boost = boost;
        this.prev = null;
        this.next = null;
    }
}

class Heavy_rounds extends Item {
    constructor(boost = 0) {
        super("HeavyRounds");
        this.damage_boost = boost;
        this.prev = null;
        this.next = null;
    }
}

class Shell extends Item {
    constructor(boost = 0) {
        super("Shell");
        this.damage_boost = boost;
        this.prev = null;
        this.next = null;
    }
}

// ================================================================
// MAGAZINES
// ================================================================
class Magazine extends Item {
    constructor(size = 5) {
        super("Magazine");
        this.max = size;
    }
}

class MagLight extends Magazine {
    constructor(size = 5) {
        super(size);
        this.cursor = null;
        this.current_count = 0;
    }

    load(round) {
        if (this.current_count >= this.max) {
            return;
        }
        round.prev = null;
        round.next = this.cursor;
        if (this.cursor) this.cursor.prev = round;
        this.cursor = round;
        this.current_count++;
    }

    unload() {
        if (!this.cursor) return null;
        let top = this.cursor;
        this.cursor = this.cursor.next;
        if (this.cursor) this.cursor.prev = null;
        top.next = null;
        top.prev = null;
        this.current_count--;
        return top;
    }
}

class MagHeavy extends Magazine {
    constructor(size = 5) {
        super(size);
        this.cursor = null;
        this.current_count = 0;
    }

    load(round) {
        if (this.current_count >= this.max) {
            return;
        }
        round.prev = null;
        round.next = this.cursor;
        if (this.cursor) this.cursor.prev = round;
        this.cursor = round;
        this.current_count++;
    }

    unload() {
        if (!this.cursor) return null;
        let top = this.cursor;
        this.cursor = this.cursor.next;
        if (this.cursor) this.cursor.prev = null;
        top.next = null;
        top.prev = null;
        this.current_count--;
        return top;
    }
}

class MagShell extends Magazine {
    constructor(size = 4) {
        super(size);
        this.cursor = null;
        this.current_count = 0;
    }

    load(round) {
        if (this.current_count >= this.max) {
            return;
        }
        round.prev = null;
        round.next = this.cursor;
        if (this.cursor) this.cursor.prev = round;
        this.cursor = round;
        this.current_count++;
    }

    unload() {
        if (!this.cursor) return null;
        let top = this.cursor;
        this.cursor = this.cursor.next;
        if (this.cursor) this.cursor.prev = null;
        top.next = null;
        top.prev = null;
        this.current_count--;
        return top;
    }
}

// ================================================================
// GUN BASE
// ================================================================
class Gun extends Weapon {
    constructor(name = "null", damage = 0) {
        super(name, damage);
        this.chamber = null;
        this.mag = null;
    }

    load_to_chamber(round) {
        this.chamber = round;
    }

    load_from_mag() {
        if (this.mag && this.mag.cursor) {
            this.chamber = this.mag.unload();
        }
    }

    discard_round() {
        this.chamber = null;
    }

    discard_mag() {
        this.mag = null;
    }

    load_mag(mag) {
        this.mag = mag;
    }

    use() {
        let out = this.chamber;
        if (!this.chamber) {
            return null;
        }
        this.chamber = null;
        if (this.mag && this.mag.cursor) {
            this.chamber = this.mag.unload();
        }
        return out;
    }
}

// ================================================================
// WEAPON TYPES
// ================================================================
class Revolver extends Gun {
    constructor(name = "null_rev", damage = 0) {
        super(name, damage);
        this.mag = new MagLight(6);
        for (let i = 0; i < this.mag.max; i++) {
            this.mag.load(new Light_rounds(10));
        }
    }

    discard_mag() {}

    use() {
        if (!this.chamber && this.mag && this.mag.cursor) {
            this.chamber = this.mag.cursor;
        }
        if (!this.chamber) return null;

        let out = this.chamber;
        this.chamber = null;

        if (this.mag && this.mag.cursor) {
            if (this.mag.cursor.next) {
                this.mag.cursor = this.mag.cursor.next;
            } else {
                let tmp = this.mag.cursor;
                while (tmp.prev) tmp = tmp.prev;
                this.mag.cursor = tmp;
            }
        }
        return out;
    }
}

class Hand_gun extends Gun {
    constructor(name = "null_handgun", damage = 0, externalMag = null) {
        super(name, damage);
        if (externalMag) this.mag = externalMag;
        else {
            this.mag = new MagLight(5);
            for (let i = 0; i < this.mag.max; i++) {
                this.mag.load(new Light_rounds(10));
            }
        }
        if (this.mag.cursor) this.load_from_mag();
    }
}

class Rifle extends Gun {
    constructor(name = "null_rifle", damage = 0, externalMag = null) {
        super(name, damage);
        if (externalMag) this.mag = externalMag;
        else {
            this.mag = new MagHeavy(5);
            for (let i = 0; i < this.mag.max; i++) {
                this.mag.load(new Heavy_rounds(15));
            }
        }
        if (this.mag.cursor) this.load_from_mag();
    }
}

class Shotgun extends Gun {
    constructor(name = "null_shotgun", damage = 0) {
        super(name, damage);
        this.mag = new MagShell(4);
        for (let i = 0; i < this.mag.max; i++) {
            this.mag.load(new Shell(20));
        }
        if (this.mag.cursor) this.load_from_mag();
    }

    discard_mag() {}
}

class DBarrel_Shotgun extends Weapon {
    constructor(name = "null_dbarrel", damage = 0) {
        super(name, damage);
        this.chamber1 = new Shell(20);
        this.chamber2 = new Shell(20);
    }

    load_shell(shell) {
        if (!this.chamber1) this.chamber1 = shell;
        else if (!this.chamber2) this.chamber2 = shell;
    }

    use(barrel = 1) {
        if (barrel === 1) {
            if (!this.chamber1) return null;
            let out = this.chamber1;
            this.chamber1 = null;
            return out;
        }
        if (!this.chamber2) return null;
        let out = this.chamber2;
        this.chamber2 = null;
        return out;
    }

    discard_shells() {
        this.chamber1 = null;
        this.chamber2 = null;
    }
}

// ================================================================
// MELEE
// ================================================================
class Melee extends Weapon {
    constructor(name = "Melee", damage = 0) {
        super(name, damage);
    }
}

// ================================================================
// BAG
// ================================================================
class Bag {
    constructor() {
        this.items = [];
    }
    add(item) {
        this.items.push(item);
    }
}

// ================================================================
// PLAYER
// ================================================================
class Player {
    constructor(name = "zero", position = 1500, velocity = 4.0) {
        this.name = name;
        this.position = position;
        this.velocity = velocity;

        this.health = 100;
        this.saturation = 100;
        this.hydration = 100;
        this.illness = 1;

        this.saturationDrain = 10;
        this.hydrationDrain = 10;

        this.main_hand = null;
        this.off_hand = null;
        this.melee = null;

        this.bag = new Bag();
    }
}

// ================================================================
// ENEMY
// ================================================================
class Enemy {
    constructor() {
        this.name = "Infected";
        this.health = 50;
        this.weapon = new Melee("Spatula", 5);
    }
}

// ================================================================
// HAND CHASING
// ================================================================
class Hand {
    constructor(pos = 0) {
        this.position = pos;
        this.velocity = 4.017361;
        this.rest_velocity = 0.00926;
    }
}

// ================================================================
// SURVIVAL UPDATE
// ================================================================
function update_survival(p) {
    let f = p.illness / 300;
    p.saturation -= p.saturationDrain * (1 + f);
    p.hydration -= p.hydrationDrain * (1 + f);
    if (p.saturation < 0) p.saturation = 0;
    if (p.hydration < 0) p.hydration = 0;

    p.illness += 10;
    if (p.illness > 100) p.illness = 100;
}

// ================================================================
// SIMPLE COUNT + CONSUME FUNCTIONS
// ================================================================
function count_items(bag, type) {
    return bag.items.filter(it => it instanceof type).length;
}

function consume_item(player, type) {
    for (let i = 0; i < player.bag.items.length; i++) {
        let it = player.bag.items[i];
        if (it instanceof type) {
            if (it instanceof Food) {
                player.saturation += it.sat_value;
                if (player.saturation > 100) player.saturation = 100;
            }
            else if (it instanceof Drink) {
                player.hydration += it.hyd_value;
                if (player.hydration > 100) player.hydration = 100;
            }
            else if (it instanceof Healing) {
                player.health += it.heal_value;
                if (player.health > 100) player.health = 100;
            }
            else if (it instanceof Cure) {
                player.illness -= it.cure_value;
                if (player.illness < 0) player.illness = 0;
            }
            player.bag.items.splice(i, 1);
            return true;
        }
    }
    return false;
}

// ================================================================
// EVERYTHING BELOW THIS POINT WOULD BE HANDLED BY UI IN JS,
// SO IT IS OMITTED BECAUSE YOU REQUESTED LOGIC ONLY.
// ================================================================
