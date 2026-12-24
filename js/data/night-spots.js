// Where night life's own things are (js/game/nightlife.js, T.night.life), the same for every player:
//   MOONLEAF_SPOTS   where moonleaf may grow in the Forest at night, [x, y]: open ground anyone can walk to, clear of
//                    every picture, the tall grass and the boss's stones, far apart, in order top to bottom
//   MOTH_LAMPS       the lamps the moths go round, by map, [x, y, standX, standY]: the lamp's light (the moths' middle)
//                    and the open ground by its foot where the player stands to catch one
//
// Written by tools/art/nightspots.py from the scenes' data: change it there, not here.
export const MOONLEAF_SPOTS = {
    forest: [[226,206],[830,198],[534,314],[1266,318],[206,338],[878,322],[258,438],[374,422],[1038,470],[762,506],[826,598],[942,638],[1206,618],[510,698],[666,710],[866,762],[1130,798],[706,814],[1002,806],[338,914],[498,894],[886,890],[1150,898],[466,1022],[738,1022],[938,998],[590,1058],[878,1098],[1006,1058],[670,1146]],
};
export const MOTH_LAMPS = {
    plaza: [[62,128,62,162],[272,128,274,162],[408,128,410,162],[618,128,618,162],[62,240,62,274],[272,240,274,274],[408,240,410,274],[618,240,618,274],[296,351,298,386],[384,351,386,386]],
    outpost: [[293,76,290,94],[251,98,250,118],[321,110,318,130],[313,152,310,170]],
};
