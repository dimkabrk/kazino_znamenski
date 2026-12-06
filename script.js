
// ==========================================
// ЗНАМЕНСКИЙ CASINO
// Полный игровой скрипт
// ==========================================

const COST = 100;

// Символы и награды
const symbols = [
    { icon: "🍒", prize: 50 },
    { icon: "🍀", prize: 100 },
    { icon: "⭐", prize: 200 },
    { icon: "🔔", prize: 500 },
    { icon: "💎", prize: 1000 },
    { icon: "👑", prize: 5000 },
    { icon: "💀", prize: 0 }
];

// Элементы страницы
const balanceElement = document.getElementById("balance");
const resultElement = document.getElementById("result");
const button = document.getElementById("spinButton");
const modal = document.getElementById("errorModal");
const spinMusic = document.getElementById("spinMusic");

const slots = [
    document.getElementById("slot1"),
    document.getElementById("slot2"),
    document.getElementById("slot3")
];

// ==========================================
// БАЛАНС
// ==========================================

const savedBalance = sessionStorage.getItem("znamensky_balance");

let balance = savedBalance === null
    ? 1000
    : Number(savedBalance);

if (!Number.isFinite(balance) || balance < 0) {
    balance = 1000;
}

let spinning = false;
let audioContext = null;

function updateBalance() {
    balanceElement.textContent =
        balance.toLocaleString("ru-RU");

    sessionStorage.setItem(
        "znamensky_balance",
        String(balance)
    );
}

// ==========================================
// СЛУЧАЙНЫЕ СИМВОЛЫ
// ==========================================

function randomSymbol() {
    return symbols[
        Math.floor(Math.random() * symbols.length)
    ];
}

// ==========================================
// ЗВУКОВАЯ СИСТЕМА
// ==========================================

function initAudio() {
    if (!audioContext) {
        const AudioContextClass =
            window.AudioContext ||
            window.webkitAudioContext;

        if (AudioContextClass) {
            audioContext = new AudioContextClass();
        }
    }

    if (
        audioContext &&
        audioContext.state === "suspended"
    ) {
        audioContext.resume();
    }
}

function tone(
    frequency,
    duration,
    type = "sine",
    volume = 0.06,
    endFrequency = null
) {
    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    const now = audioContext.currentTime;

    oscillator.type = type;

    oscillator.frequency.setValueAtTime(
        frequency,
        now
    );

    if (endFrequency !== null) {
        oscillator.frequency.exponentialRampToValueAtTime(
            Math.max(1, endFrequency),
            now + duration
        );
    }

    gain.gain.setValueAtTime(volume, now);

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(now + duration);
}

// Звук запуска барабанов
function playStartSound() {
    tone(150, 0.35, "sawtooth", 0.045, 90);
    tone(220, 0.25, "triangle", 0.035, 130);
}

// Щелчок остановки барабана
function playStopSound() {
    tone(720, 0.07, "square", 0.025, 430);
}

// Звук проигрыша
function playLoseSound() {
    tone(280, 0.28, "triangle", 0.055, 150);

    setTimeout(() => {
        tone(180, 0.35, "triangle", 0.045, 100);
    }, 170);
}

// Звук выигрыша
function playWinSound() {
    [523, 659, 784, 1046].forEach((note, index) => {
        setTimeout(() => {
            tone(note, 0.28, "sine", 0.055);
        }, index * 130);
    });
}

// Звук джекпота
function playJackpotSound() {
    [523, 659, 784, 1046, 1318, 1568]
        .forEach((note, index) => {
            setTimeout(() => {
                tone(note, 0.42, "sine", 0.07);
            }, index * 120);
        });
}

// ==========================================
// МУЗЫКА
// ==========================================

function startMusic() {
    if (!spinMusic) return;

    spinMusic.volume = 0.35;
    spinMusic.currentTime = 0;

    spinMusic.play().catch(() => {
        console.info(
            "Не удалось запустить music.mp3"
        );
    });
}

function stopMusic() {
    if (!spinMusic) return;

    spinMusic.pause();
    spinMusic.currentTime = 0;
}

// ==========================================
// ОКНО ОШИБКИ
// ==========================================

function showError() {
    modal.classList.add("show");

    document
        .getElementById("closeModal")
        .focus();
}

function closeModal() {
    modal.classList.remove("show");
}

document
    .getElementById("closeModal")
    .addEventListener("click", closeModal);

modal.addEventListener("click", (event) => {
    if (event.target === modal) {
        closeModal();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeModal();
    }
});

// ==========================================
// ЗАПУСК БАРАБАНОВ
// ==========================================

function spin() {
    // Защита от повторного нажатия
    if (spinning) return;

    // Проверка баланса
    if (balance < COST) {
        showError();
        return;
    }

    spinning = true;

    initAudio();

    // Снимаем стоимость вращения
    balance -= COST;
    updateBalance();

    button.disabled = true;

    resultElement.textContent =
        "Барабаны вращаются...";

    resultElement.style.color = "#aaa";

    // Запуск звуков и музыки
    playStartSound();
    startMusic();

    // Запускаем анимацию
    slots.forEach(slot => {
        slot.classList.add("spinning");
    });

    const animation = setInterval(() => {
        slots.forEach(slot => {
            slot.textContent = randomSymbol().icon;
        });
    }, 90);

    // ======================================
    // СЛУЧАЙНОЕ ВРЕМЯ ОТ 3 ДО 15 СЕКУНД
    // ======================================

    const spinDuration =
        Math.floor(Math.random() * 12001) + 3000;

    // Заранее определяем итоговую комбинацию
    const finalSymbols = [
        randomSymbol(),
        randomSymbol(),
        randomSymbol()
    ];

    // Каждый барабан останавливается отдельно
    const stopTimes = [
        Math.floor(spinDuration * 0.55),
        Math.floor(spinDuration * 0.78),
        spinDuration
    ];

    stopTimes.forEach((delay, index) => {
        setTimeout(() => {

            slots[index].textContent =
                finalSymbols[index].icon;

            slots[index].classList.remove("spinning");

            playStopSound();

            // После третьего барабана завершаем игру
            if (index === 2) {
                finishSpin(finalSymbols, animation);
            }

        }, delay);
    });
}

// ==========================================
// РЕЗУЛЬТАТ ВРАЩЕНИЯ
// ==========================================

function finishSpin(finalSymbols, animation) {

    clearInterval(animation);

    const [first, second, third] = finalSymbols;

    let prize = 0;

    // Проверяем три одинаковых символа
    const triple =
        first.icon === second.icon &&
        second.icon === third.icon;

    if (triple) {

        if (first.icon === "👑") {
            prize = 5000;
        } else {
            prize = first.prize * 3;
        }

    } else {

        // Проверяем две одинаковые картинки
        const pair =
            first.icon === second.icon ||
            second.icon === third.icon ||
            first.icon === third.icon;

        if (pair) {
            prize = 50;
        }
    }

    // ======================================
    // ВЫИГРЫШ
    // ======================================

    if (prize > 0) {

        balance += prize;

        resultElement.textContent =
            `ПОБЕДА! +${prize.toLocaleString("ru-RU")} ⓩ`;

        resultElement.style.color = "#d9b45b";

        // Джекпот
        if (
            triple &&
            first.icon === "👑"
        ) {

            resultElement.textContent =
                "👑 ДЖЕКПОТ! +5 000 ⓩ";

            playJackpotSound();

        } else {

            playWinSound();
        }

    } else {

        // ==================================
        // ПРОИГРЫШ
        // ==================================

        resultElement.textContent =
            "МИМО. УДАЧА СЕГОДНЯ НЕ НА ТВОЕЙ СТОРОНЕ.";

        resultElement.style.color = "#999";

        playLoseSound();
    }

    // Обновляем баланс
    updateBalance();

    // Останавливаем музыку
    stopMusic();

    // Разрешаем новое вращение
    spinning = false;
    button.disabled = false;

    // Проверяем, остались ли деньги
    if (balance < COST) {
        setTimeout(showError, 800);
    }
}

// ==========================================
// ПОДКЛЮЧЕНИЕ КНОПКИ
// ==========================================

button.addEventListener("click", spin);

// Первоначальное отображение баланса
updateBalance();
