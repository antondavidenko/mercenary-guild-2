var GameModel = function() 
{
	this.canvasH = window.innerHeight; //810; 
	this.canvasW = (this.canvasH/810)*550; //550; 
	this.canvasL = (window.innerWidth-this.canvasW)/2;
	this.scaleFactor = this.canvasH/810;
	
	this._lenSide = 68;
	this._fieldMaxX = 8;
	this._fieldMaxY = 8;
	this._gameField;
	this._selectedUnit = 0; // object if selected
	
	var _unitsInfo = new UnitsInfo();
	this._unitsAssetsList = _unitsInfo._unitsAssetsList;
	this._unitsTypes = _unitsInfo._unitsTypes;
	this._getTypeByAssetId = _unitsInfo._getTypeByAssetId;
	this._getTeamIdByAssetId = _unitsInfo._getTeamIdByAssetId;
	
	this.idCpuTeam = 1;
	this.idPlayerTeam = 0;
	this.getTeam = function(idTeam)
	{
		var res = [];
		var i = 0;
		var j = 0;
		var tile = tile;
		for (j=0; j<this._fieldMaxY; j++)
		{		
			for (i=0; i<this._fieldMaxX; i++)
			{
				tile = this._gameField[i][j];
				if (tile)  
				{
					var assetId = gameView._tileManager._tileUnitManager.getAssetIdByUnitId(tile);
					var teamId = gameModel._getTeamIdByAssetId[assetId];
					if (teamId == idTeam)
					{
						var member = {};
						member.unitId = tile;
						member.x = i;
						member.y = j;
						member.movId = this._unitsTypes[this._getTypeByAssetId[assetId]].movId;
						res.push(member);
					}
				}
			}
		}
		
		return res;
	}	

	var _levelsList = new LevelsList();
	this._levels = _levelsList.lists;
	
	this.imagesToLoadArray = [
		"units/blue/blue1.png",
		"units/blue/blue2.png",
		"units/blue/blue3.png", 
		"units/blue/blue4.png", 
		"units/blue/blue5.png", 
		"units/blue/blue6.png", 
		"units/red/red1.png",
		"units/red/red2.png",
		"units/red/red3.png", 
		"units/red/red4.png", 
		"units/red/red5.png", 
		"units/red/red6.png", 
		"units/icons/ico1.png",
		"units/icons/ico2.png",
		"units/icons/ico3.png",		
		"units/icons/ico4.png",	
		"units/icons/ico5.png",	
		"units/icons/ico6.png",
		"ui/window.png",
		"ui/window_small.png",
		"ui/panel.png",
		"ui/button.png",
		"field/ground_b.png",
		"field/ground_w.png",
		"field/selection_red.png",
		"field/selection_white.png",
		"ui/logo.png"
	];
}