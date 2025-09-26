let body, grid, ctx, btnNewGame, pTurn;
let mat;
let player, win = "no", values;
body = document.getElementById("body");
btnNewGame = document.getElementById("btnNewGame");
let gameID = document.getElementById("gameID");
let username = document.getElementById("username");
let flag = 0
const width = 700;
const height = 600;
const step = 100;


function sendHttpGetRequest(url, callback) {
  let req = new XMLHttpRequest();
  req.onreadystatechange = () => {
    if (req.readyState == 4) {
      if (req.status == 200) {
        callback(req.responseText);
      }
    }
  };
  req.open("GET", url, true);
  req.send();
}

function init() {
  sendHttpGetRequest("http://localhost:3000/api/init?gameID=" + values.gameID + "&username=" + values.username, (res) => {
    let amountOfPlayers = parseInt(res);
    if (amountOfPlayers == 1) {
      pTurn = document.createElement("p");
      body.appendChild(pTurn);
      pTurn.style.color = "rgb(0, 139, 219)";
      pTurn.style.fontSize = 20;
      pTurn.innerHTML = "please wait for an opponent"
    }
    else if (amountOfPlayers == 2) {
      if (pTurn != undefined) pTurn.remove();
      generateGrid();
    }
    pull();
  });

}

function turn(i, j) {
  sendHttpGetRequest("http://localhost:3000/api/turn?i=" + i + "&j=" + j + "&win=" + win + "&gameID=" + values.gameID + "&username=" + values.username, (res) => {
    let playerObj = JSON.parse(res);
    editBox(j * 100, i * 100, playerObj.turn);
    pTurn.innerHTML = playerObj.turnText;


    if (playerObj.turnText == "player1 won" || playerObj.turnText == "player2 won")
      win = "yes";
  });
}

function getInput() {
  values = {
    gameID: gameID.value,
    username: username.value
  }
  if (values.gameID == "" || values.username == "") return false;
  return values;
}

function gridOnClicked(ev) {
  let j = parseInt(ev.offsetX / 100);
  let i = parseInt(ev.offsetY / 100);

  turn(i, j);

}

function editBox(x, y, player) {
  ctx.beginPath();
  ctx.arc(x + 50, y + 50, 35, 0, 2 * Math.PI);
  switch (player) {
    case "empty": ctx.fillStyle = "white"; break;
    case "player1": ctx.fillStyle = "red"; break;
    case "player2": ctx.fillStyle = "yellow"; break;
  }
  ctx.fill();
}

function generateGrid() {
  sendHttpGetRequest("http://localhost:3000/api/generateGrid", (res) => {
    if (flag == 0) {
      flag = 1;
      grid = document.createElement("canvas");
      body.appendChild(grid);
      grid.width = width;
      grid.height = height;
      ctx = grid.getContext("2d");
      ctx.fillStyle = "blue";
      ctx.fillRect(0, 0, width, height);
      pTurn = document.createElement("p");
      body.appendChild(pTurn);
      pTurn.style.color = "rgb(0, 139, 219)";
      pTurn.style.fontSize = 20;
    }
    pTurn.innerHTML = res + " turn"
    btnNewGame.innerHTML = "new game";


    for (let i = 0; i < height; i += step) {
      for (let j = 0; j < width; j += step) {
        editBox(j, i, "empty");
      }
    }
    grid.onclick = (event) => gridOnClicked(event);
  });
}
function pull() {
  sendHttpGetRequest("http://localhost:3000/api/pull", (res) => {
    if (res == "keep waiting") {
      setTimeout(pull, 1000);
      return;

    }
    let resParse = JSON.parse(res);
    let turnHtml = resParse.turnHtml;
    let mat = resParse.matrix;
    let isStart = resParse.isStart;
    console.log(isStart);

    if (isStart) generateGrid();
    for (let i = 0; i < height; i += step) {
      for (let j = 0; j < width; j += step) {
        editBox(j, i, mat[i / 100][j / 100].takenBy);
      }
    }
    pTurn.innerHTML = turnHtml;

  });
  setTimeout(pull, 1000);
}

btnNewGame.onclick = () => {


  let inputs = getInput();
  if (inputs == false) return;
  if (btnNewGame.innerHTML == "start game") {
    init();

  }
  else if (btnNewGame.innerHTML == "new game")
    generateGrid();
};
