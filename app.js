document.addEventListener('DOMContentLoaded', () => {
    // تحديد العناصر الأساسية للواجهة
    const homeScreen = document.getElementById('home-screen');
    const roomScreen = document.getElementById('room-screen');
    const gameScreen = document.getElementById('game-screen');
    const votingScreen = document.getElementById('voting-screen');
    const endGameScreen = document.getElementById('end-game-screen');

    const createRoomBtn = document.getElementById('create-room-btn');
    const joinRoomBtn = document.getElementById('join-room-btn');
    const startGameBtn = document.getElementById('start-game-btn');
    const newGameBtn = document.getElementById('new-game-btn');
    const playerCard = document.getElementById('player-card');
    const cardWord = document.getElementById('card-word');
    const questionInput = document.getElementById('question-input');
    const submitQuestionBtn = document.getElementById('submit-question-btn');
    const timerDisplay = document.getElementById('timer-display');
    const qaSection = document.getElementById('qa-section');
    const votingPlayersContainer = document.getElementById('voting-players-container');
    const endGameResult = document.getElementById('end-game-result');

    let playerName = '';
    let roomCode = '';
    let isRoomOwner = false;
    let players = {};
    let timerInterval;

    // قائمة الكلمات
    const words = [
        "منزل", "سماء", "شجرة", "بحر", "قمر", "سيارة", "قلم", "كتاب", "طاولة", "كرسي", "هاتف",
        "مدينة", "شارع", "شمس", "ليل", "نجمة", "وردة", "قطة", "كلب", "طعام", "خبز", "ماء",
        "قهوة", "شاي", "حاسوب", "باب", "نافذة", "غرفة", "حديقة", "مطبخ", "سفر", "وقت", "حب",
        "سلام", "ضوء", "ظل", "صوت", "كلمة", "حرف", "جملة", "قصة", "شعر", "أغنية", "رسم",
        "لون", "صورة", "كاميرا", "حلم", "واقع", "ذكرى", "مستقبل", "ماضي", "رياح", "مطر",
        "ثلج", "نار", "دخان", "عشب", "زهرة", "غيمة", "سحابة", "جبل", "وادي", "صحراء", "نهر",
        "بحيرة", "جزيرة", "طريق", "جسر", "قارب", "سفينة", "طائرة", "قطار", "دراجة", "كرة",
        "ملعب", "هدف", "فوز", "خسارة", "عمل", "جهد", "نجاح", "فشل", "أمل", "يأس", "فرح",
        "حزن", "ضحكة", "دمعة", "قلب", "عقل", "روح", "جسد", "يد", "قدم", "عين", "أذن", "أنف"
    ];

    // وظيفة للتبديل بين الشاشات
    function switchScreen(screenId) {
        const screens = document.querySelectorAll('.screen');
        screens.forEach(screen => screen.classList.remove('active'));
        document.getElementById(screenId).classList.add('active');
    }

    // وظيفة لإنشاء غرفة جديدة
    createRoomBtn.addEventListener('click', () => {
        playerName = document.getElementById('player-name').value.trim();
        if (!playerName) {
            alert('الرجاء إدخال اسمك.');
            return;
        }

        isRoomOwner = true;
        roomCode = Math.random().toString(36).substring(2, 6).toUpperCase();
        
        database.ref('غرف/' + roomCode).set({
            حالة_اللعبة: 'انتظار',
            اللاعبون: {
                [playerName]: {
                    الاسم: playerName,
                    الدور: 'منشئ',
                    الحالة: 'نشط'
                }
            }
        });

        document.getElementById('display-room-code').textContent = roomCode;
        switchScreen('room-screen');
        listenToRoomChanges(roomCode);
    });

    // وظيفة للانضمام إلى غرفة
    joinRoomBtn.addEventListener('click', () => {
        playerName = document.getElementById('player-name').value.trim();
        roomCode = document.getElementById('room-code').value.trim().toUpperCase();
        if (!playerName || !roomCode) {
            alert('الرجاء إدخال اسمك ورمز الغرفة.');
            return;
        }

        const roomRef = database.ref('غرف/' + roomCode);
        roomRef.once('value').then((snapshot) => {
            if (snapshot.exists()) {
                const roomData = snapshot.val();
                const playersInRoom = roomData.اللاعبون;
                if (Object.keys(playersInRoom).length < 6) {
                    if (playersInRoom[playerName]) {
                        alert('هذا الاسم مستخدم في الغرفة بالفعل. الرجاء اختيار اسم آخر.');
                        return;
                    }
                    roomRef.child('اللاعبون').child(playerName).set({
                        الاسم: playerName,
                        الدور: 'عادي',
                        الحالة: 'نشط'
                    });
                    document.getElementById('display-room-code').textContent = roomCode;
                    switchScreen('room-screen');
                    listenToRoomChanges(roomCode);
                } else {
                    alert('الغرفة ممتلئة.');
                }
            } else {
                alert('رمز الغرفة غير صحيح.');
            }
        });
    });

    // وظيفة للاستماع لتحديثات الغرفة من Firebase
    function listenToRoomChanges(code) {
        const roomRef = database.ref('غرف/' + code);
        roomRef.on('value', (snapshot) => {
            const roomData = snapshot.val();
            if (!roomData) {
                // إذا تم حذف الغرفة
                alert('تم حذف الغرفة. الرجاء العودة للصفحة الرئيسية.');
                switchScreen('home-screen');
                return;
            }
            players = roomData.اللاعبون;
            const playerCount = Object.keys(players).length;

            if (roomData.حالة_اللعبة === 'انتظار') {
                updateRoomScreen(players, playerCount);
            } else if (roomData.حالة_اللعبة === 'جارية') {
                updateGameScreen(roomData);
            } else if (roomData.حالة_اللعبة === 'تصويت') {
                updateVotingScreen(roomData);
            } else if (roomData.حالة_اللعبة === 'انتهت') {
                updateEndGameScreen(roomData);
            }
        });
    }

    function updateRoomScreen(playersData, count) {
        switchScreen('room-screen');
        const playersList = document.getElementById('players-list');
        playersList.innerHTML = '';
        for (const player in playersData) {
            const li = document.createElement('li');
            li.textContent = playersData[player].الاسم;
            playersList.appendChild(li);
        }

        if (isRoomOwner) {
            if (count >= 2 && count <= 6) {
                startGameBtn.disabled = false;
                document.getElementById('player-count-warning').style.display = 'none';
            } else {
                startGameBtn.disabled = true;
                document.getElementById('player-count-warning').style.display = 'block';
            }
        }
    }

    // وظيفة بدء اللعبة (للمُنشئ فقط)
    startGameBtn.addEventListener('click', () => {
        if (!isRoomOwner) return;

        const playersArray = Object.keys(players);
        const impostorIndex = Math.floor(Math.random() * playersArray.length);
        const impostorName = playersArray[impostorIndex];
        const secretWord = words[Math.floor(Math.random() * words.length)];

        // تحديث Firebase لبدء اللعبة
        const roomRef = database.ref('غرف/' + roomCode);
        roomRef.update({
            حالة_اللعبة: 'جارية',
            الكلمة_السرية: secretWord,
            الامبوستر: impostorName,
            الأسئلة: {}
        });

        // تعيين الأدوار للاعبين
        for (const player of playersArray) {
            roomRef.child('اللاعبون/' + player + '/الدور').set(player === impostorName ? 'امبوستر' : 'عادي');
            roomRef.child('اللاعبون/' + player + '/التصويت').set('');
        }
    });

    // تحديث شاشة اللعب
    function updateGameScreen(roomData) {
        switchScreen('game-screen');
        const myRole = roomData.اللاعبون[playerName].الدور;
        const myStatus = roomData.اللاعبون[playerName].الحالة;
        const secretWord = roomData.الكلمة_السرية;

        // عرض الكلمة أو دور الامبوستر
        if (myRole === 'امبوستر') {
            cardWord.textContent = 'أنت الشكاك (الامبوستر)!';
        } else {
            cardWord.textContent = secretWord;
        }

        // قلب البطاقة
        playerCard.addEventListener('click', () => {
            playerCard.classList.toggle('flipped');
        });

        // إدارة مرحلة الأسئلة والإجابات
        if (myStatus === 'نشط') {
            // هنا يجب إضافة منطق المؤقت والأسئلة
        }
    }

    // وظيفة تبدأ مؤقت اللعبة
    function startTimer() {
        let timeLeft = 50;
        timerDisplay.textContent = timeLeft;
        timerInterval = setInterval(() => {
            timeLeft--;
            timerDisplay.textContent = timeLeft;
            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                // هنا يتم الانتقال إلى مرحلة الإجابات أو التصويت
            }
        }, 1000);
    }

    // وظيفة لإرسال سؤال
    submitQuestionBtn.addEventListener('click', () => {
        const question = questionInput.value.trim();
        if (question && players[playerName].الحالة === 'نشط') {
            const roomRef = database.ref('غرف/' + roomCode);
            roomRef.child('الأسئلة/' + Date.now()).set({
                السؤال: question,
                اللاعب: playerName
            });
            questionInput.value = '';
            submitQuestionBtn.disabled = true; // لمنع إرسال أكثر من سؤال
        }
    });

    // وظيفة تحديث شاشة التصويت
    function updateVotingScreen(roomData) {
        switchScreen('voting-screen');
        votingPlayersContainer.innerHTML = '';
        const activePlayers = Object.keys(roomData.اللاعبون).filter(p => roomData.اللاعبون[p].الحالة === 'نشط');

        activePlayers.forEach(player => {
            if (player === playerName) return;
            const voteCard = document.createElement('div');
            voteCard.classList.add('player-vote-card');
            voteCard.textContent = player;
            voteCard.addEventListener('click', () => {
                // التصويت على اللاعب
                database.ref('غرف/' + roomCode + '/اللاعبون/' + playerName + '/التصويت').set(player);
                const allCards = document.querySelectorAll('.player-vote-card');
                allCards.forEach(card => card.classList.remove('voted'));
                voteCard.classList.add('voted');
            });
            votingPlayersContainer.appendChild(voteCard);
        });

        // هنا يجب إضافة منطق التحقق من اكتمال التصويت وحساب الأصوات
        // ثم الانتقال إلى شاشة النهاية أو الجولة التالية
    }

    // وظيفة تحديث شاشة النهاية
    function updateEndGameScreen(roomData) {
        switchScreen('end-game-screen');
        const result = roomData.نتيجة_اللعبة;
        const impostorName = roomData.الامبوستر;

        if (result === 'فوز_الفريق') {
            endGameResult.textContent = `مبروك، تم صيد الامبوستر وهو: ${impostorName}!`;
            endGameResult.classList.add('win');
        } else if (result === 'فوز_الامبوستر') {
            endGameResult.textContent = `فاز الامبوستر! وكان هو: ${impostorName}!`;
            endGameResult.classList.add('lose');
        }
    }

    // زر بدء لعبة جديدة
    newGameBtn.addEventListener('click', () => {
        if (!isRoomOwner) {
            alert('فقط منشئ الغرفة يمكنه بدء لعبة جديدة.');
            return;
        }
        // إعادة تهيئة الغرفة للعبة جديدة
        const roomRef = database.ref('غرف/' + roomCode);
        roomRef.update({
            حالة_اللعبة: 'انتظار',
            الكلمة_السرية: '',
            الامبوستر: '',
            الأسئلة: {},
            نتيجة_اللعبة: ''
        });

        for (const player in players) {
            if (players[player].الحالة === 'مقصى') {
                roomRef.child('اللاعبون/' + player + '/الحالة').set('نشط');
            }
            roomRef.child('اللاعبون/' + player + '/الدور').set('عادي');
            roomRef.child('اللاعبون/' + player + '/التصويت').set('');
        }
    });

    // منطق متقدم (مثال على كيفية إدارة حالة اللعبة)
    // يمكن إضافة المزيد من الدوال للتحكم في اللعبة بناءً على حالة Firebase
    function handleGameFlow(roomData) {
        const gameStatus = roomData.حالة_اللعبة;
        if (gameStatus === 'جارية') {
            // هنا نتحقق من اكتمال مرحلة الأسئلة
            const numActivePlayers = Object.keys(players).filter(p => players[p].الحالة === 'نشط').length;
            const numQuestions = Object.keys(roomData.الأسئلة || {}).length;

            if (numQuestions >= numActivePlayers) {
                // إذا كتب كل اللاعبين أسئلتهم، ننتقل إلى مرحلة التصويت
                database.ref('غرف/' + roomCode + '/حالة_اللعبة').set('تصويت');
            }
        } else if (gameStatus === 'تصويت') {
            const numActivePlayers = Object.keys(players).filter(p => players[p].الحالة === 'نشط').length;
            let numVotes = 0;
            const votes = {};

            for (const player in players) {
                if (players[player].الحالة === 'نشط' && players[player].التصويت) {
                    numVotes++;
                    const votedFor = players[player].التصويت;
                    votes[votedFor] = (votes[votedFor] || 0) + 1;
                }
            }

            if (numVotes >= numActivePlayers) {
                // اكتمال التصويت، نحسب النتائج
                const mostVoted = Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0];

                if (mostVoted === roomData.الامبوستر) {
                    database.ref('غرف/' + roomCode + '/حالة_اللعبة').set('انتهت');
                    database.ref('غرف/' + roomCode + '/نتيجة_اللعبة').set('فوز_الفريق');
                } else {
                    // إقصاء اللاعب والاستمرار
                    database.ref('غرف/' + roomCode + '/اللاعبون/' + mostVoted + '/الحالة').set('مقصى');
                    // هنا يجب إعادة اللعبة بكلمة جديدة
                }
            }
        }
    }
});