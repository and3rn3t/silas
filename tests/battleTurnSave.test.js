/**
 * @jest-environment jsdom
 */

// Tests the battle functions of script.js in a sandbox with small stubs.
// Only the real startBattle, performPlayerAction and performEnemyAction are run.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');

function extractFunction(name) {
    const start = source.indexOf(`function ${name}(`);
    if (start < 0) throw new Error(`function ${name} not found`);
    const end = source.indexOf('\n}\n', start);
    return source.slice(start, end + 3);
}

function createGame(seedState) {
    const store = { state: JSON.parse(JSON.stringify(seedState)) };
    const timers = [];
    const dataManager = {
        getGameState: () => JSON.parse(JSON.stringify(store.state)),
        saveGameState: state => {
            store.state = JSON.parse(JSON.stringify(state));
        },
        updateQuestProgress: () => {}
    };
    const element = () => ({ textContent: '', style: {} });
    const sandbox = {
        dataManager,
        document: { getElementById: element, querySelector: element },
        setTimeout: fn => timers.push(fn),
        getCurrentWeather: () => ({ effects: { enemyDangerMod: 1.5 }, name: 'Storm', emoji: '⛈️' }),
        ensureCodex: () => {},
        unlockBestiaryEntry: () => {},
        addCodexLog: () => {},
        updateGameDisplay: () => {},
        updateQuestDisplay: () => {},
        calculatePlayerDamage: () => 10,
        calculateEnemyDamage: () => 5,
        useSkill: () => ({}),
        processStatusEffects: () => {},
        checkAchievements: () => {},
        endBattle: (state, victory) => {
            state.inBattle = false;
            state.currentEnemy = null;
            state.battleTurn = 'player';
            dataManager.saveGameState(state);
            sandbox.__ended = victory;
        }
    };
    vm.createContext(sandbox);
    vm.runInContext(
        ['startBattle', 'performPlayerAction', 'performEnemyAction'].map(extractFunction).join('\n'),
        sandbox
    );
    return { sandbox, store, timers, dataManager };
}

const enemy = () => ({ name: 'Slime', rarity: 'common', image: '🟢', hp: 55, attack: 10, xp: 5, gold: 3 });

const state = () => ({
    level: 1,
    hp: 100,
    maxHp: 100,
    mana: 10,
    maxMana: 10,
    attack: 15,
    inBattle: false,
    battleTurn: 'player',
    currentEnemy: null,
    skills: { cooldowns: {} },
    statusEffects: {},
    currentLocation: 'castle',
    inventory: []
});

describe('battle turn state is saved', () => {
    test('startBattle works on a copy and leaves the encounter entry unchanged', () => {
        const { sandbox, store } = createGame(state());
        const shared = enemy();
        sandbox.startBattle(store.state, shared);
        expect(shared.attack).toBe(10);
        expect(shared.currentHp).toBeUndefined();
        expect(store.state.currentEnemy.attack).toBe(15);
        expect(store.state.currentEnemy.name).toBe('Slime');
    });

    test('enemy health goes down over several turns and survives the next getGameState()', () => {
        const { sandbox, store, timers } = createGame(state());
        sandbox.startBattle(store.state, enemy());
        for (const expectedEnemyHp of [45, 35, 25]) {
            sandbox.performPlayerAction('attack');
            expect(timers).toHaveLength(1);
            expect(store.state.currentEnemy.currentHp).toBe(expectedEnemyHp);
            expect(store.state.battleTurn).toBe('enemy');
            timers.shift()();
            expect(store.state.battleTurn).toBe('player');
            expect(sandbox.dataManager.getGameState().currentEnemy.currentHp).toBe(expectedEnemyHp);
        }
        expect(store.state.hp).toBe(85);
        expect(store.state.inBattle).toBe(true);
    });

    test('a second click before the enemy moves is ignored', () => {
        const { sandbox, store, timers } = createGame(state());
        sandbox.startBattle(store.state, enemy());
        sandbox.performPlayerAction('attack');
        sandbox.performPlayerAction('attack');
        sandbox.performPlayerAction('heavy_attack');
        expect(store.state.currentEnemy.currentHp).toBe(45);
        expect(timers).toHaveLength(1);
    });
});
