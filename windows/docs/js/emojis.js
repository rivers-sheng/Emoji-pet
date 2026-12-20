(function () {
    'use strict';

    const PetApp = window.PetApp = window.PetApp || {};

    PetApp.EMOJI_SET = {
        cat: {
            idle:    "(=^{eye}ω{eye}^=)",
            walk:    "(=^{eye}ω{eye}^=)ﾉ",
            drag:    "(=^{eye}ω{eye}^=)?",
            sleep:   "(=-ω-)=zZ",
            dizzy:   "(@_@)",
            happy:   "(=^{eye}ω{eye}^=)♪",
            shocked: "(°Д°)",
            angry:   "(=｀ω´=)",
            love:    "(=^ ♡ ω ♡ ^=)",
            sad:    "(=；ω；=)",
            hungry:  "(=^；ω；^=)🍖",
            bored:   "(=－ω－=)",
            curious: "(=｡ω｡=)",
            yawn:    "(=-ω-)=o",
            shake:   "(*>ω<*)"
        },
        dog: {
            idle:    "▼{eye}ᴥ{eye}▼",
            walk:    "▼{eye}ᴥ{eye}▼ﾉ",
            drag:    "▼{eye}ᴥ{eye}▼?",
            sleep:   "▼-ᴥ-▼=zZ",
            dizzy:   "(@_@)",
            happy:   "▼{eye}ᴥ{eye}▼♪",
            shocked: "▼OᴥO▼",
            angry:   "▼｀ᴥ´▼",
            love:    "▼♡ᴥ♡▼",
            sad:    "▼；ᴥ；▼",
            hungry:  "▼；ᴥ；▼🍖",
            bored:   "▼－ᴥ－▼",
            curious: "▼｡ᴥ｡▼",
            yawn:    "▼-ᴥ-▼=o",
            shake:   "▼*>ᴥ<*▼"
        },
        fox: {
            idle:    "(ᵔ{eye}ω{eye}ᵔ)",
            walk:    "(ᵔ{eye}ω{eye}ᵔ)ﾉ",
            drag:    "(ᵔ{eye}ω{eye}ᵔ)?",
            sleep:   "(ᵔ-ω-ᵔ)=zZ",
            dizzy:   "(@_@)",
            happy:   "(ᵔ{eye}ω{eye}ᵔ)♪",
            shocked: "(ᵔOωOᵔ)",
            angry:   "(ᵔ｀ω´ᵔ)",
            love:    "(ᵔ♡ω♡ᵔ)",
            sad:    "(ᵔ；ω；ᵔ)",
            hungry:  "(ᵔ；ω；ᵔ)🍖",
            bored:   "(ᵔ－ω－ᵔ)",
            curious: "(ᵔ｡ω｡ᵔ)",
            yawn:    "(ᵔ-ω-ᵔ)=o",
            shake:   "(*>ω<*)"
        }
    };

    PetApp.EYES = {
        left: '‹',
        right: '›',
        up: 'ᵔ',
        down: 'ᵕ',
        center: '•',
        blink: '-'
    };

    PetApp.resolveEmoji = function (species, state, gaze, customMap) {
        let raw;
        if (customMap && customMap[species] && customMap[species][state]) {
            raw = customMap[species][state];
        } else {
            const set = PetApp.EMOJI_SET[species] || PetApp.EMOJI_SET.cat;
            raw = set[state] || set.idle;
        }
        const eye = PetApp.EYES[gaze] || PetApp.EYES.center;
        return raw.replace(/\{eye\}/g, eye);
    };

    PetApp.DIALOGUES = {
        zh: [
            '你好呀！', '吃了吗？', '别挤我！', '哼！', '一起睡？',
            '今天天气不错~', '你在干嘛？', '摸摸我~', '饿饿…', '嘿嘿~',
            '陪我玩嘛', '喵喵喵', '汪！', '晚安~', '早上好！',
            '无聊…', '看我看我', '别戳我啦', '好吃！', '好开心！'
        ],
        en: [
            'Hello!', 'Have you eaten?', 'Don\'t push me!', 'Hmph!',
            'Sleep together?', 'Nice weather~', 'What are you doing?',
            'Pet me~', 'Hungry...', 'Hehe~', 'Play with me', 'Meow~',
            'Woof!', 'Good night~', 'Good morning!', 'Bored...',
            'Look at me', 'Don\'t poke me', 'Tasty!', 'So happy!'
        ]
    };

    PetApp.TIME_DIALOGUES = {
        zh: { morning: '早安~', noon: '吃饭啦！', evening: '晚上好~', night: '晚安~' },
        en: { morning: 'Good morning~', noon: 'Lunch time!', evening: 'Good evening~', night: 'Good night~' }
    };

    PetApp.WEATHER_DIALOGUES = {
        zh: { sunny: '出去玩！', rainy: '收衣服啦', snowy: '好冷…', cloudy: '多云啦', foggy: '雾好大', storm: '打雷了！' },
        en: { sunny: 'Let\'s go out!', rainy: 'Bring the laundry in', snowy: 'So cold...', cloudy: 'Cloudy', foggy: 'Foggy', storm: 'Thunder!' }
    };

    PetApp.FESTIVAL_DIALOGUES = {
        zh: { christmas: '圣诞快乐！', newyear: '新年快乐！', halloween: '万圣节快乐！' },
        en: { christmas: 'Merry Christmas!', newyear: 'Happy New Year!', halloween: 'Happy Halloween!' }
    };
})();