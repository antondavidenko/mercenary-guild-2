//--------------------------  CONST ------------------------------------------------------------

//--------------------------  VARIABLES --------------------------------------------------------
var _progressVal = 0;
var _progressInterval;

this.gameModel;
this.gameView;
//--------------------------  GAME LOGIC -------------------------------------------------------
function gameInit() {
	gameModel = new GameModel();
	gameView = new GameView();
	
	gameView.loadView();
	_progressInterval = setInterval(function(){progressTimer()}, 20);//200
}

function progressTimer() {
	_progressVal++;
	gameView.setupProgress(_progressVal);
	if (_progressVal>10)
	{
		clearInterval(_progressInterval);
	}
}
//--------------------------  ON START -------------------------------------------------------
$(function () {
	gameInit();
});