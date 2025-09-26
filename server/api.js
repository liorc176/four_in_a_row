let mysql = require('mysql');

let connParams = {
    host: "localhost",
    user: "root",
    password: "qwe123",
    database: "mydb"
};
let pool = mysql.createPool(connParams);


let counter = 0, funcFlag = 0;
let mat, emptyMatStr, matstr = "";
const height = 6;
const width = 7;
const step = 100;
let turnHTML = { turnText: "player1's turn" };
let values = {}, gameFromDB = {};

function init(req, res, q) {
    if (!q["gameID"] || !q["username"]) {
        res.writeHead(400);
        res.end();
        return;
    }
    
    values.gameID = q["gameID"];
    values.username = q["username"];
    pool.getConnection((err, conn) => {
        if (err) {
            console.log("connection failed" + err);
        }
        conn.query("SELECT gameID,player1,player2 FROM games WHERE gameID = ?", [values.gameID], (err, result) => {
            if (err) {
                conn.release();
                res.writeHead(400);
                res.end();
                return;
            }
            if (result.length == 0) {
                conn.query("INSERT INTO games(gameID,player1) VALUES(?,?)", [values.gameID, values.username], (err, result) => {
                    if (err) {
                        conn.release();
                        res.writeHead(400);
                        res.end();
                        return;
                    }
                    turnHTML = { turnText: values.username + "'s turn" };
                    conn.release();
                });
                
                res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
                res.end("1");
                return;
            }
            else if (result.length == 1) {

                gameFromDB = {
                    gameID: result[0].gameID,
                    player1: result[0].player1,
                    player2: result[0].player2
                }
                if (gameFromDB.player1 && gameFromDB.player2) {
                    res.writeHead(400);
                    res.end();
                    return;
                }
                conn.query("UPDATE games SET player2=? WHERE gameID =?", [values.username, values.gameID], (err, result) => {
                    if (err) {
                        conn.release();
                        res.writeHead(400);
                        res.end();
                        return;
                    }
                });
                gameFromDB.player2 = values.username;
                conn.release();
                res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
                res.end("2");
                return;

            }
        });
    });

}


function generateGrid(req, res, q) {
    counter = 0;
    mat = [];
    for (let i = 0; i < height; i++) {
        mat[i] = []
        for (let j = 0; j < width; j++) {
            mat[i][j] = {
                x: j * step,
                y: i * step,
                takenBy: "empty"
            }
        }
    }
    emptyMatStr = JSON.stringify(mat);
    updateStateOfGame();
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(gameFromDB.player1);
}



function turn(req, res, q) {
    if (!q["i"] || !q["j"] || !q["win"] || !q["gameID"] || !q["username"]) {
        res.writeHead(400);
        res.end();
        return;
    }
    if (q["win"] == "yes") {
        res.writeHead(200);
        res.end();
        return;
    }
    let i = parseInt(q["i"]);
    let j = parseInt(q["j"]);

    if (isNaN(i) || isNaN(j)) {
        res.writeHead(400);
        res.end();
        return;
    }
    if (i > height || j > width || i < 0 || j < 0) {
        res.writeHead(400);
        res.end();
        return;
    }
    if (i < height - 1) {
        if (mat[i + 1][j].takenBy == "empty") {
            res.writeHead(400);
            res.end();
            return;
        }
    }
    if (mat[i][j].takenBy != "empty") {
        res.writeHead(400);
        res.end();
        return;
    }
    if (counter % 2 == 0) {
        counter++;
        mat[i][j].takenBy = "player1";
        updateStateOfGame();
        if (isWin(i, j, "player1")) {
            turnHTML = { turn: "player1", turnText: "player1 won" };
            res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
            res.end(JSON.stringify(turnHTML));
            return;
        }
        turnHTML = { turn: "player1", turnText: gameFromDB.player2 + " turn" };
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify(turnHTML));
    }
    else {
        counter++;
        mat[i][j].takenBy = "player2";
        updateStateOfGame();
        if (isWin(i, j, "player2")) {
            turnHTML = { turn: "player2", turnText: gameFromDB.player2 + " won" };
            res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
            res.end(JSON.stringify(turnHTML));
            return;
        }
        turnHTML = { turn: "player2", turnText: gameFromDB.player1 + " turn" };
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify(turnHTML));
    }
}

function isWin(i, j, player) {
    if (check(i, j, 1, 1, player)) return true;
    if (check(i, j, -1, 1, player)) return true;
    if (check(i, j, 1, 0, player)) return true;
    if (check(i, j, 0, 1, player)) return true;
    return false;
}
function check(i, j, moveI, moveJ, player) {
    let streak = 0;
    while (i - moveI >= 0 && i - moveI <= (height - 1) && j - moveJ >= 0 && j - moveJ <= (width - 1)) {
        i -= moveI;
        j -= moveJ;
    }
    while (i + moveI >= -1 && i + moveI <= height && j + moveJ >= -1 && j + moveJ <= width) {
        if (mat[i][j].takenBy == player) streak++
        else streak = 0;
        if (streak == 4) return true;
        i += moveI;
        j += moveJ;
    }
    return false;
}
function updateStateOfGame() {

    matstr = JSON.stringify(mat);
    pool.getConnection((err, conn) => {
        if (err) {
            console.log("connection failed" + err);
            conn.release();
            return
        }
        conn.query("UPDATE games SET stateOfGame=? WHERE gameID =?", [matstr, gameFromDB.gameID], (err, result) => {
            if (err) {
                console.log("update failed" + err);
                return;
            }
            conn.release();
        })
    });
}
function getStateOfGame(callback) {
    pool.getConnection((err, conn) => {
        if (err) {
            console.log("connection failed" + err);
            conn.release();
            return;
        }
        conn.query("SELECT stateOfGame FROM games WHERE gameID =?", [values.gameID], (err, result) => {
            if (err) {
                conn.release()
                console.log("select failed" + err);
                return;
            }

            if (result.length == 0) return;
            matstr = result[0].stateOfGame;
            if (matstr == undefined || matstr == null) return;
            mat = JSON.parse(matstr);
            conn.release();
            callback();
        })
    });
}
function pull(req, res, q) {
    getStateOfGame(() => {
        if (matstr == undefined || matstr == null) {
            res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
            res.end("keep waiting");
            return;
        }
        let data = { matrix: mat, turnHtml: turnHTML.turnText, isStart: false }
        
        if (matstr == emptyMatStr && funcFlag == 0) {
                       
            funcFlag = 1
            data.isStart = true;
        }


        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify(data));
    });
}
exports.turn = turn;
exports.init = init;
exports.generateGrid = generateGrid;
exports.pull = pull;