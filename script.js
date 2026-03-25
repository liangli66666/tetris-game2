// 游戏配置
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
const NEXT_BLOCK_SIZE = 25;

// 方块定义
const SHAPES = [
    [[1, 1, 1, 1]], // I
    [[1, 1], [1, 1]], // O
    [[0, 1, 0], [1, 1, 1]], // T
    [[0, 1, 1], [1, 1, 0]], // S
    [[1, 1, 0], [0, 1, 1]], // Z
    [[1, 0, 0], [1, 1, 1]], // J
    [[0, 0, 1], [1, 1, 1]]  // L
];

const COLORS = [
    '#00ffff', // I - 青色发光
    '#ffff00', // O - 黄色发光
    '#ff00ff', // T - 紫色发光
    '#00ff00', // S - 绿色发光
    '#ff0066', // Z - 红色发光
    '#0099ff', // J - 蓝色发光
    '#ff9900'  // L - 橙色发光
];

// 特殊方块定义
const SPECIAL_SHAPES = {
    // 超大方块 - 5x5的十字形
    hugeCross: {
        shape: [
            [0, 0, 1, 0, 0],
            [0, 0, 1, 0, 0],
            [1, 1, 1, 1, 1],
            [0, 0, 1, 0, 0],
            [0, 0, 1, 0, 0]
        ],
        color: '#ffffff',
        name: '巨型十字',
        effect: 'massive'
    },
    // 迷你方块 - 1x1
    miniDot: {
        shape: [[1]],
        color: '#00ffaa',
        name: '迷你点',
        effect: 'mini'
    },
    // 迷你T型 - 2x2
    miniT: {
        shape: [[0, 1], [1, 1]],
        color: '#ffaa00',
        name: '迷你T',
        effect: 'mini'
    },
    // 不规则形状 - 十字形加角
    irregular: {
        shape: [
            [1, 0, 1],
            [0, 1, 0],
            [1, 0, 1],
            [0, 1, 0]
        ],
        color: '#ff00ff',
        name: '不规则X',
        effect: 'irregular'
    },
    // 分散形状 - 对角线
    scattered: {
        shape: [
            [1, 0, 0, 0],
            [0, 1, 0, 0],
            [0, 0, 1, 0],
            [0, 0, 0, 1]
        ],
        color: '#00ffff',
        name: '分散线',
        effect: 'scattered'
    },
    // 环形形状 - 中空方块
    hollow: {
        shape: [
            [1, 1, 1],
            [1, 0, 1],
            [1, 1, 1]
        ],
        color: '#ffff00',
        name: '中空块',
        effect: 'hollow'
    },
    // 宽条 - 3x6
    wideBar: {
        shape: [
            [1],
            [1],
            [1],
            [1],
            [1],
            [1]
        ],
        color: '#ff6666',
        name: '超级竖条',
        effect: 'tall'
    },
    // 螺旋形状
    spiral: {
        shape: [
            [1, 1, 0, 0],
            [0, 1, 1, 0],
            [0, 0, 1, 1],
            [1, 0, 0, 1]
        ],
        color: '#66ff66',
        name: '螺旋',
        effect: 'irregular'
    }
};

// 游戏状态
let canvas, ctx, nextCanvas, nextCtx;
let board = [];
let currentPiece = null;
let nextPiece = null;
let score = 0;
let level = 1;
let lines = 0;
let gameInterval = null;
let isPlaying = false;
let isPaused = false;
let lastCommentTime = 0;
let consecutiveMisses = 0;
let totalPlacedPieces = 0;
let linesClearedThisRound = 0;

// 玩家操作习惯追踪
let playerStats = {
    rotations: 0,
    moves: 0,
    fastDrops: 0,
    softDrops: 0,
    specialPiecesUsed: 0,
    timeSpent: 0,
    startTime: null,
    placementsPerColumn: Array(10).fill(0),
    tetrisCount: 0,
    avgMoveTime: 0,
    moveTimes: []
};

// AI评价系统
const AI_COMMENTS = {
    start: [
        "开始你的表演吧，让我看看能坚持多久。",
        "终于肯开始了？别让我失望。",
        "准备好了吗？别太快结束哦。",
        "又来了？这次能坚持10秒吗？",
        "开始吧，我会带着审视的目光看着您。"
    ],
    good: [
        "不错，继续加油！",
        "这个操作很有水平！",
        "很好的表现，保持这样的节奏！",
        "看到您的进步了，继续努力！",
        "这波操作很稳，赞一个！",
        "您正在变得越来越好！",
        "这个思路很棒！"
    ],
    excellent: [
        "太棒了！四连消，精彩！",
        "这个四连消简直完美！",
        "厉害！这就是高手的水平！",
        "太惊艳了，四连消！",
        "漂亮！您让这个游戏更有趣了！",
        "这就是实力的证明，太强了！"
    ],
    poor: [
        "这个操作...再想想？",
        "有点可惜，下次会更好。",
        "这个位置不太理想哦。",
        "还可以再优化一下。",
        "这操作...有点勉强。",
        "建议您再练习一下基本操作。",
        "我是AI都觉得这步有点草率。"
    ],
    pause: [
        "休息一下？需要我帮您思考下一步吗？",
        "暂停了，终于肯承认自己需要帮助了。",
        "时间很宝贵，您确定要现在暂停？",
        "又暂停？您的思考速度堪比冰川移动。"
    ],
    gameOver: [
        "结束了，下次会更好！",
        "别灰心，练习是成功的关键。",
        "这只是开始，再试一次吧。",
        "游戏结束，但我看到了您的努力。",
        "再来一局？您一定可以做得更好！",
        "这个分数...嗯，确实有提升空间。",
        "看来今天状态不太好，要不休息一下？"
    ],
    leveling: [
        "升级了！新的挑战来了！",
        "终于升级了，继续加油！",
        "升级成功！速度加快，准备好！",
        "不错不错！升级了！",
        "新等级，新挑战！"
    ],
    singleLine: [
        "消除一行，继续努力！",
        "不错，一步一步来。",
        "消除了一行，保持这个节奏！",
        "一行也要这么久？算了，继续吧。"
    ],
    doubleLine: [
        "两行！很棒的表现！",
        "双连消！继续加油！",
        "不错！两行消得很漂亮！",
        "太好了，两行！"
    ],
    tripleLine: [
        "三连消！太厉害了！",
        "精彩！三连消！",
        "这就是水平！三行！",
        "太棒了，三连消继续保持！"
    ],
    almostFull: [
        "快满了，小心点！",
        "高度警告，注意！",
        "还有救，但需要小心了！",
        "快到顶了，别放弃！",
        "这都要堆满了，我建议您开始祈祷。"
    ],
    quickDrop: [],
    specialHuge: [
        "哇！巨型十字！这东西可不好放！",
        "超大方块来了,祝你好运！",
        "这个巨型方块...您确定能放下？",
        "特殊方块触发！这个是大家伙！"
    ],
    specialMini: [
        "迷你方块,简单模式？",
        "这么小？您会喜欢的。",
        "迷你方块,给您一点喘息机会。",
        "这算是奖励吧。"
    ],
    specialIrregular: [
        "不规则方块！考验脑力！",
        "这个形状...很有意思。",
        "不规则方块,祝您好运。",
        "特殊形状出现了！"
    ],
    specialHollow: [
        "中空方块！里面可以填东西！",
        "特殊方块！中间是空的！",
        "这个设计很巧妙,好好利用！"
    ],
    specialTall: [
        "超级竖条！直接填满一列！",
        "这个方块可以直接到顶！",
        "超级竖条,机会难得！"
    ],

    // 游戏快结束时的建议
    nearEndPanic: [
        "别慌！深呼吸，仔细看看有没有空位。",
        "快结束了，冷静下来重新规划！",
        "别着急下落！先找到最合适的位置。",
        "还有希望！别放弃，仔细观察！"
    ],
    nearEndSlow: [
        "动作太慢了！现在需要更快决策！",
        "别犹豫！快速下落比完美更重要！",
        "现在不是思考的时候，快速行动！",
        "速度！速度！您需要更快一点！"
    ],
    nearEndTooHigh: [
        "您堆得太高了！尝试消除更多行！",
        "高度太高了，优先消除行数！",
        "现在需要消除行数来降低高度！",
        "不要再堆高了，想办法消除！"
    ],

    // 游戏结束后的个性化建议
    suggestBetter: [
        "今天表现不错，但还有进步空间。",
        "您有潜力，多练习会更好。",
        "保持这个节奏，下次会更强！"
    ],
    suggestMoreAggressive: [
        "您太保守了！尝试更多冒险操作！",
        "别总是求稳，有时候冒险会有好结果！",
        "敢于挑战！您的策略太谨慎了！",
        "大胆一点！有时候需要赌一把！"
    ],
    suggestMoreCautious: [
        "您太激进了！需要更谨慎的策略！",
        "别总是冒险！稳扎稳打更重要！",
        "慢下来！您需要更仔细地规划！",
        "不要太冲动，冷静思考！"
    ],
    suggestFaster: [
        "您的反应速度需要提高！",
        "多练习，提高决策速度！",
        "尝试更快地移动方块！",
        "练习可以提高您的反应能力！"
    ],
    suggestPractice: [
        "多练习基本操作，打好基础！",
        "您需要更熟练掌握旋转和移动！",
        "练习是进步的关键，继续努力！",
        "基础操作还不够熟练，多练习！"
    ],
    suggestPlanning: [
        "您需要更好地规划方块布局！",
        "提前规划，不要临时决定！",
        "尝试思考下一步要做什么！",
        "布局思维需要加强！"
    ],
    suggestTetris: [
        "您很少创造四连消，多练习！",
        "尝试为I方块预留位置！",
        "为四连消做准备，会更有趣！",
        "四连消是高手的标志！"
    ]
};

// 显示AI评价
function showAIComment(category) {
    const comments = AI_COMMENTS[category];
    const comment = comments[Math.floor(Math.random() * comments.length)];
    const commentElement = document.getElementById('aiComment');

    // 添加打字机效果
    commentElement.textContent = '';
    let i = 0;
    const typeWriter = () => {
        if (i < comment.length) {
            commentElement.textContent += comment.charAt(i);
            i++;
            setTimeout(typeWriter, 30);
        }
    };
    typeWriter();
}

// 生成随机评价（基于游戏状态）
function generateRandomComment() {
    if (!isPlaying || isPaused) return;

    const efficiency = linesClearedThisRound / Math.max(1, totalPlacedPieces - 5);

    // 连续失误时给出建议，降低触发频率
    if (consecutiveMisses >= 4) {
        showAIComment('poor');
        consecutiveMisses = 0;
    } else if (efficiency > 0.5 && linesClearedThisRound > 0 && Math.random() < 0.25) {
        showAIComment('good');
    } else if (efficiency < 0.2 && totalPlacedPieces > 10 && Math.random() < 0.15) {
        // 效率过低时偶尔嘲讽
        showAIComment('poor');
    }
}

// 初始化
function init() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    nextCanvas = document.getElementById('nextCanvas');
    nextCtx = nextCanvas.getContext('2d');

    canvas.width = COLS * BLOCK_SIZE;
    canvas.height = ROWS * BLOCK_SIZE;
    nextCanvas.width = NEXT_BLOCK_SIZE * 4;
    nextCanvas.height = NEXT_BLOCK_SIZE * 4;

    document.getElementById('startBtn').addEventListener('click', startGame);
    document.getElementById('muteBtn').addEventListener('click', toggleAudio);
    document.addEventListener('keydown', handleKeyPress);

    // 初始绘制
    drawGame();
}

// 开始游戏
function startGame() {
    // 初始化音频系统
    audioSystem.init().then(() => {
        console.log('音频系统已初始化');
        // 延迟播放背景音乐,确保用户点击已经发生
        setTimeout(() => {
            audioSystem.playBackgroundMusic();
        }, 100);
    });

    // 重置状态
    board = Array(ROWS).fill(null).map(() => Array(COLS).fill(0));
    score = 0;
    level = 1;
    lines = 0;
    isPlaying = true;
    isPaused = false;
    consecutiveMisses = 0;
    totalPlacedPieces = 0;
    linesClearedThisRound = 0;

    // 重置玩家统计数据
    playerStats = {
        rotations: 0,
        moves: 0,
        fastDrops: 0,
        softDrops: 0,
        specialPiecesUsed: 0,
        timeSpent: 0,
        startTime: Date.now(),
        placementsPerColumn: Array(10).fill(0),
        tetrisCount: 0,
        avgMoveTime: 0,
        moveTimes: []
    };

    updateStats();

    // 显示开始评价
    showAIComment('start');

    // 清除之前的计时器
    if (gameInterval) {
        clearInterval(gameInterval);
    }

    // 生成第一个方块
    nextPiece = createPiece();
    spawnNewPiece();

    // 绘制初始画面
    drawGame();

    // 开始游戏循环
    gameInterval = setInterval(gameLoop, 1000);

    document.getElementById('startBtn').textContent = '重新开始';
}

// 创建新方块
function createPiece() {
    // 15%概率生成特殊方块
    if (Math.random() < 0.15) {
        return createSpecialPiece();
    }

    const index = Math.floor(Math.random() * SHAPES.length);
    return {
        shape: SHAPES[index].map(row => [...row]),
        color: COLORS[index],
        x: Math.floor(COLS / 2) - 1,
        y: 0,
        isSpecial: false
    };
}

// 创建特殊方块
function createSpecialPiece() {
    const specialKeys = Object.keys(SPECIAL_SHAPES);
    const key = specialKeys[Math.floor(Math.random() * specialKeys.length)];
    const special = SPECIAL_SHAPES[key];

    const piece = {
        shape: special.shape.map(row => [...row]),
        color: special.color,
        x: Math.floor(COLS / 2) - Math.floor(special.shape[0].length / 2),
        y: 0,
        isSpecial: true,
        specialName: special.name,
        specialEffect: special.effect
    };

    // 根据特殊效果调整位置
    if (special.effect === 'tall') {
        piece.x = Math.floor(COLS / 2);
    } else if (special.effect === 'massive') {
        piece.x = Math.floor(COLS / 2) - 2;
    }

    // 播放特殊方块音效
    audioSystem.playSpecialPiece();

    return piece;
}

// 生成新方块
function spawnNewPiece() {
    currentPiece = nextPiece;
    nextPiece = createPiece();

    // 确保新方块在中心位置
    currentPiece.x = Math.floor(COLS / 2) - Math.floor(currentPiece.shape[0].length / 2);
    currentPiece.y = 0;

    // 如果是特殊方块,显示对应的AI评论
    if (currentPiece.isSpecial) {
        showSpecialPieceComment(currentPiece.specialEffect);
    }

    drawNextPiece();

    // 检查游戏是否结束
    if (checkCollision(currentPiece.x, currentPiece.y, currentPiece.shape)) {
        endGame();
        return false;
    }
    return true;
}

// 显示特殊方块的AI评论
function showSpecialPieceComment(effect) {
    const commentMap = {
        'massive': 'specialHuge',
        'mini': 'specialMini',
        'irregular': 'specialIrregular',
        'hollow': 'specialHollow',
        'tall': 'specialTall',
        'scattered': 'specialIrregular'
    };
    const category = commentMap[effect] || 'specialIrregular';
    showAIComment(category);
}

// 游戏主循环
function gameLoop() {
    if (!isPlaying || isPaused) return;

    if (currentPiece && canMove(currentPiece.x, currentPiece.y + 1)) {
        currentPiece.y++;
    } else if (currentPiece) {
        totalPlacedPieces++;
        // 锁定方块
        lockPiece();
        // 消除完整行
        clearLines();
        // 生成新方块
        if (!spawnNewPiece()) {
            return;
        }

        // 随机评价，降低触发概率
        if (Math.random() < 0.12) {
            generateRandomComment();
        }

        // 检查是否快要游戏结束
        checkNearEndCondition();
    }

    drawGame();
}

// 检查游戏快结束的情况并给出建议
function checkNearEndCondition() {
    // 计算最高的方块高度
    let highestPoint = ROWS;
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            if (board[y][x] !== 0) {
                highestPoint = Math.min(highestPoint, y);
                break;
            }
        }
        if (highestPoint < ROWS) break;
    }

    // 如果高度超过15行,给出警告建议
    if (highestPoint <= 5 && Math.random() < 0.3) {
        showAIComment('nearEndTooHigh');
    } else if (highestPoint <= 8) {
        // 根据操作速度给出不同建议
        const avgMoveTime = calculateAverageMoveTime();
        if (avgMoveTime > 2000) {
            // 操作太慢
            if (Math.random() < 0.25) {
                showAIComment('nearEndSlow');
            }
        } else {
            // 可能是恐慌,需要冷静
            if (Math.random() < 0.2) {
                showAIComment('nearEndPanic');
            }
        }
    }
}

// 计算平均操作时间
function calculateAverageMoveTime() {
    if (playerStats.moveTimes.length < 2) return 0;
    let totalTime = 0;
    for (let i = 1; i < playerStats.moveTimes.length; i++) {
        totalTime += playerStats.moveTimes[i] - playerStats.moveTimes[i - 1];
    }
    return totalTime / (playerStats.moveTimes.length - 1);
}

// 检查碰撞
function checkCollision(x, y, shape) {
    for (let row = 0; row < shape.length; row++) {
        for (let col = 0; col < shape[row].length; col++) {
            if (shape[row][col]) {
                const newX = x + col;
                const newY = y + row;

                // 检查边界
                if (newX < 0 || newX >= COLS || newY >= ROWS) {
                    return true;
                }

                // 检查是否与已有方块重叠
                if (newY >= 0 && board[newY][newX] !== 0) {
                    return true;
                }
            }
        }
    }
    return false;
}

// 检查是否可以移动
function canMove(newX, newY) {
    return !checkCollision(newX, newY, currentPiece.shape);
}

// 锁定方块到棋盘
function lockPiece() {
    for (let row = 0; row < currentPiece.shape.length; row++) {
        for (let col = 0; col < currentPiece.shape[row].length; col++) {
            if (currentPiece.shape[row][col]) {
                const boardY = currentPiece.y + row;
                const boardX = currentPiece.x + col;
                if (boardY >= 0 && boardY < ROWS && boardX >= 0 && boardX < COLS) {
                    board[boardY][boardX] = currentPiece.color;
                    // 追踪每列的方块放置数量
                    playerStats.placementsPerColumn[boardX]++;
                }
            }
        }
    }

    // 追踪特殊方块使用
    if (currentPiece.isSpecial) {
        playerStats.specialPiecesUsed++;
        const bonusMap = {
            'massive': 50,
            'mini': 10,
            'irregular': 20,
            'hollow': 25,
            'tall': 30,
            'scattered': 15
        };
        const bonus = bonusMap[currentPiece.specialEffect] || 15;
        score += bonus;
        updateStats();
    }
}

// 消除完整行
function clearLines() {
    let linesCleared = 0;

    for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every(cell => cell !== 0)) {
            board.splice(y, 1);
            board.unshift(Array(COLS).fill(0));
            linesCleared++;
            y++;
        }
    }

    if (linesCleared > 0) {
        const points = [0, 100, 300, 500, 800];
        score += points[linesCleared] * level;
        lines += linesCleared;
        linesClearedThisRound += linesCleared;
        consecutiveMisses = 0;

        // 追踪四连消
        if (linesCleared === 4) {
            playerStats.tetrisCount++;
        }

        const oldLevel = level;
        level = Math.floor(lines / 10) + 1;
        updateStats();

        // 根据消除行数给出不同评价和音效
        if (linesCleared === 1) {
            showAIComment('singleLine');
            audioSystem.playLineClear(1);
        } else if (linesCleared === 2) {
            showAIComment('doubleLine');
            audioSystem.playLineClear(2);
        } else if (linesCleared === 3) {
            showAIComment('tripleLine');
            audioSystem.playLineClear(3);
        } else if (linesCleared === 4) {
            showAIComment('excellent');
            audioSystem.playTetris();
        }

        // 升级评价和音效
        if (level > oldLevel) {
            setTimeout(() => {
                showAIComment('leveling');
                audioSystem.playLevelUp();
            }, 500);
        }

        // 更新速度
        clearInterval(gameInterval);
        const speed = Math.max(100, 1000 - (level - 1) * 100);
        gameInterval = setInterval(gameLoop, speed);
    } else {
        consecutiveMisses++;
    }

    // 检查是否接近满屏，降低触发概率
    checkBoardHeight();
}

// 检查棋盘高度
function checkBoardHeight() {
    let height = 0;
    for (let y = 0; y < ROWS; y++) {
        if (board[y].some(cell => cell !== 0)) {
            height = ROWS - y;
            break;
        }
    }

    if (height >= 16 && Math.random() < 0.3) {
        showAIComment('almostFull');
    }
}

// 更新统计信息
function updateStats() {
    document.getElementById('score').textContent = score;
    document.getElementById('level').textContent = level;
    document.getElementById('lines').textContent = lines;
}

// 旋转方块
function rotatePiece() {
    const rotated = currentPiece.shape[0].map((_, i) =>
        currentPiece.shape.map(row => row[i]).reverse()
    );

    if (!checkCollision(currentPiece.x, currentPiece.y, rotated)) {
        currentPiece.shape = rotated;
    } else if (!checkCollision(currentPiece.x - 1, currentPiece.y, rotated)) {
        currentPiece.x--;
        currentPiece.shape = rotated;
    } else if (!checkCollision(currentPiece.x + 1, currentPiece.y, rotated)) {
        currentPiece.x++;
        currentPiece.shape = rotated;
    }
}

// 绘制方块
function drawBlock(context, x, y, size, color, isCurrent = false, isSpecial = false) {
    // 特殊方块的额外发光效果
    const glowIntensity = isSpecial ? (isCurrent ? 35 : 20) : (isCurrent ? 20 : 10);
    context.shadowBlur = glowIntensity;
    context.shadowColor = color;

    // 特殊方块的脉冲效果
    if (isSpecial && isCurrent) {
        const pulse = Math.sin(Date.now() / 200) * 0.3 + 0.7;
        context.globalAlpha = pulse;
    }

    // 主体
    context.fillStyle = color;
    context.fillRect(x, y, size, size);

    // 高光效果
    context.fillStyle = 'rgba(255, 255, 255, 0.4)';
    context.fillRect(x, y, size, size / 4);
    context.fillRect(x, y, size / 4, size);

    // 阴影效果
    context.fillStyle = 'rgba(0, 0, 0, 0.3)';
    context.fillRect(x + size - size / 4, y, size / 4, size);
    context.fillRect(x, y + size - size / 4, size, size / 4);

    // 霓虹边框
    context.shadowBlur = isSpecial ? 20 : (isCurrent ? 15 : 5);
    context.strokeStyle = isSpecial ? 'rgba(255, 255, 255, 1)' : 'rgba(255, 255, 255, 0.8)';
    context.lineWidth = isSpecial ? 3 : 2;
    context.strokeRect(x + 1, y + 1, size - 2, size - 2);

    // 重置阴影和透明度
    context.shadowBlur = 0;
    context.globalAlpha = 1;
}

// 绘制游戏画面
function drawGame() {
    // 清空画布 - 深色背景
    ctx.fillStyle = '#0a0a10';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 绘制网格线 - 赛博朋克风格
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= COLS; x++) {
        ctx.beginPath();
        ctx.moveTo(x * BLOCK_SIZE, 0);
        ctx.lineTo(x * BLOCK_SIZE, canvas.height);
        ctx.stroke();
    }
    for (let y = 0; y <= ROWS; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * BLOCK_SIZE);
        ctx.lineTo(canvas.width, y * BLOCK_SIZE);
        ctx.stroke();
    }

    // 绘制已锁定的方块
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            if (board[y][x]) {
                drawBlock(ctx, x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, board[y][x], false);
            }
        }
    }

    // 绘制当前方块
    if (currentPiece) {
        for (let y = 0; y < currentPiece.shape.length; y++) {
            for (let x = 0; x < currentPiece.shape[y].length; x++) {
                if (currentPiece.shape[y][x]) {
                    const drawX = (currentPiece.x + x) * BLOCK_SIZE;
                    const drawY = (currentPiece.y + y) * BLOCK_SIZE;
                    drawBlock(ctx, drawX, drawY, BLOCK_SIZE, currentPiece.color, true, currentPiece.isSpecial || false);
                }
            }
        }
    }

    // 暂停提示
    if (isPaused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 发光文字
        ctx.shadowBlur = 30;
        ctx.shadowColor = '#ffff00';
        ctx.fillStyle = '#ffff00';
        ctx.font = 'bold 36px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('暂停', canvas.width / 2, canvas.height / 2);

        // 重置阴影
        ctx.shadowBlur = 0;
    }
}

// 绘制下一个方块
function drawNextPiece() {
    // 深色背景
    nextCtx.fillStyle = '#0a0a10';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

    if (!nextPiece) return;

    const offsetX = (nextCanvas.width - nextPiece.shape[0].length * NEXT_BLOCK_SIZE) / 2;
    const offsetY = (nextCanvas.height - nextPiece.shape.length * NEXT_BLOCK_SIZE) / 2;

    for (let y = 0; y < nextPiece.shape.length; y++) {
        for (let x = 0; x < nextPiece.shape[y].length; x++) {
            if (nextPiece.shape[y][x]) {
                drawBlock(
                    nextCtx,
                    x * NEXT_BLOCK_SIZE + offsetX,
                    y * NEXT_BLOCK_SIZE + offsetY,
                    NEXT_BLOCK_SIZE,
                    nextPiece.color,
                    false
                );
            }
        }
    }
}

// 处理键盘输入
function handleKeyPress(event) {
    if (!isPlaying || isPaused) {
        if (event.keyCode === 32 && isPlaying) {
            isPaused = !isPaused;
            drawGame();
            showAIComment('pause');
        }
        return;
    }

    // 记录操作时间
    const moveTime = Date.now();
    playerStats.moveTimes.push(moveTime);

    switch (event.keyCode) {
        case 37: // 左
            if (canMove(currentPiece.x - 1, currentPiece.y)) {
                currentPiece.x--;
                playerStats.moves++;
                drawGame();
                audioSystem.playKeyPress();
            }
            event.preventDefault();
            break;
        case 39: // 右
            if (canMove(currentPiece.x + 1, currentPiece.y)) {
                currentPiece.x++;
                playerStats.moves++;
                drawGame();
                audioSystem.playKeyPress();
            }
            event.preventDefault();
            break;
        case 40: // 下
            if (canMove(currentPiece.x, currentPiece.y + 1)) {
                currentPiece.y++;
                score += 1;
                playerStats.softDrops++;
                updateStats();
                drawGame();

                // 加速时不评价
                audioSystem.playKeyPress();
            }
            event.preventDefault();
            break;
        case 38: // 上 - 旋转
            rotatePiece();
            playerStats.rotations++;
            drawGame();
            audioSystem.playKeyPress();
            event.preventDefault();
            break;
        case 32: // 空格 - 暂停
            isPaused = !isPaused;
            drawGame();
            showAIComment('pause');
            audioSystem.playPause();
            event.preventDefault();
            break;
    }
}

// 游戏结束
function endGame() {
    isPlaying = false;
    if (gameInterval) {
        clearInterval(gameInterval);
        gameInterval = null;
    }

    // 停止背景音乐
    audioSystem.stopBackgroundMusic();

    // 播放游戏结束音效
    audioSystem.playGameOver();

    // 赛博朋克风格覆盖层
    ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 发光文字效果
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#ff00ff';

    ctx.fillStyle = '#ff00ff';
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('游戏结束', canvas.width / 2, canvas.height / 2 - 50);

    ctx.shadowBlur = 15;
    ctx.shadowColor = '#00ffff';

    ctx.fillStyle = '#00ffff';
    ctx.font = '24px Arial';
    ctx.fillText(`最终得分: ${score}`, canvas.width / 2, canvas.height / 2);

    // 重置阴影
    ctx.shadowBlur = 0;

    document.getElementById('startBtn').textContent = '重新开始';

    // 显示游戏结束评价
    showAIComment('gameOver');

    // 延迟显示个性化建议
    setTimeout(() => {
        showPersonalizedSuggestions();
    }, 2000);
}

// 显示个性化建议
function showPersonalizedSuggestions() {
    const suggestions = generatePersonalizedSuggestions();
    if (suggestions.length === 0) return;

    const commentElement = document.getElementById('aiComment');
    commentElement.textContent = '';

    let i = 0;
    const typeWriter = () => {
        if (i < suggestions.length) {
            commentElement.textContent += suggestions.charAt(i);
            i++;
            setTimeout(typeWriter, 40);
        }
    };
    typeWriter();
}

// 生成个性化建议
function generatePersonalizedSuggestions() {
    const suggestions = [];
    const totalMoves = playerStats.moves + playerStats.rotations;
    const timeSpent = (Date.now() - playerStats.startTime) / 1000; // 秒
    const efficiency = linesClearedThisRound / Math.max(1, totalPlacedPieces);
    const avgMoveTime = calculateAverageMoveTime();

    // 分析操作风格
    if (playerStats.rotations > totalMoves * 0.5) {
        suggestions.push('您太爱旋转了！有时候直接放下更好。');
    } else if (playerStats.rotations < totalMoves * 0.2) {
        suggestions.push('您很少旋转，尝试多旋转找到最佳位置。');
    }

    // 分析速度
    if (avgMoveTime > 3000) {
        suggestions.push('您的操作速度偏慢，多练习可以提高反应。');
    } else if (avgMoveTime < 500) {
        suggestions.push('您操作很快，但可能过于激进，需要更冷静思考。');
    }

    // 分析软下落使用
    if (playerStats.softDrops > totalPlacedPieces * 0.8) {
        suggestions.push('您过于依赖软下落加速，有时候等待自然下落更好。');
    }

    // 分析四连消
    if (playerStats.tetrisCount === 0 && totalPlacedPieces > 10) {
        suggestions.push('这局没有四连消，尝试为I方块预留位置。');
    }

    // 分析方块放置分布
    const maxColumnPlacements = Math.max(...playerStats.placementsPerColumn);
    const minColumnPlacements = Math.min(...playerStats.placementsPerColumn);
    if (maxColumnPlacements > minColumnPlacements * 3) {
        suggestions.push('您的方块分布不均匀，尝试利用所有列。');
    }

    // 分析特殊方块使用
    if (playerStats.specialPiecesUsed > totalPlacedPieces * 0.3) {
        suggestions.push('您很擅长利用特殊方块，继续保持！');
    }

    // 分析效率
    if (efficiency > 0.3) {
        suggestions.push('您的消除效率很高，策略不错！');
    } else if (efficiency < 0.1 && totalPlacedPieces > 10) {
        suggestions.push('消除效率偏低，尝试多创造连消机会。');
    }

    // 分析游戏时长
    if (timeSpent < 60 && score < 500) {
        suggestions.push('游戏结束得太快，需要更耐心地规划。');
    }

    // 如果没有特别建议,给一般性建议
    if (suggestions.length === 0) {
        suggestions.push('继续练习，找到适合自己的游戏风格！');
    } else {
        // 随机选择1-2个建议
        const shuffled = suggestions.sort(() => Math.random() - 0.5);
        return shuffled.slice(0, Math.min(2, shuffled.length)).join(' ');
    }

    return suggestions[0];
}

// 切换音频
function toggleAudio() {
    const isMuted = audioSystem.toggleMute();
    const btn = document.getElementById('muteBtn');
    btn.textContent = isMuted ? '🔇 音效关' : '🔊 音效开';
}

// 页面加载完成后初始化
window.onload = init;
