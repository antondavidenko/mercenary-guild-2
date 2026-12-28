var UnitsInfo = function() 
{
	this._unitsTypes = [{mov:'1 cell', ico:"units/icons/ico1.png", name:"Knifeman", movId:"cell1"},
						{mov:'horizontal and\nvertical lines', ico:"units/icons/ico2.png", name:"Bowman", movId:"lines"},
						{mov:'up to 3 cells', ico:"units/icons/ico3.png", name:"Axeman", movId:"cell3"},
						{mov:'diagonal lines', ico:"units/icons/ico4.png", name:"Asasin", movId:"diagonals"},
						{mov:'up to 6 cells', ico:"units/icons/ico5.png", name:"Mage", movId:"cell6"},
						{mov:'up to 2 cells', ico:"units/icons/ico6.png", name:"Count", movId:"cell2"}];

	this._unitsAssetsList = ["units/blue/blue1.png",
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
							"units/red/red6.png"];

	this._getTypeByAssetId = [0,1,2,3,4,5,
							  0,1,2,3,4,5];
							  
	this._getTeamIdByAssetId = [0,0,0,0,0,0,
								1,1,1,1,1,1];
							  
}