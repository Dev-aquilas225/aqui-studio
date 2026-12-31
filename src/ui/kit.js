// Les effets sonores de l'app : le SFX Kit de Wyzowl, libre de tout droit (CC0). Fait par scripts/kit.mjs, ne pas modifier à la main.
// Une ligne par son : nom de fichier | nom | rayon | avance en ms (son moment fort) | durée en ms | octets dans sons/kit.bin | dessin
export const RAYONS = {"pops":"Pops","whoosh":"Whoosh","montees":"Montées","impacts":"Impacts","basses":"Basses","argent":"Argent","alertes":"Alertes","magie":"Magie","fete":"Fête","clics":"Clics","telephone":"Téléphone","bugs":"Bugs","chiffres":"Chiffres","temps":"Temps","ecriture":"Écriture","objets":"Objets","logos":"Logos"};
let de = 0; export const KIT = Object.fromEntries(`move-bounce|Balle qui rebondit|pops|11|926|13818|z710000u7100p61lc2ifad
move-spin|Ça tourne|pops|7|1138|14006|cinsvtuqvvxwzuwxoqopij
move-spring|Ressort|pops|0|899|13527|zpmjhfecba988766554433
move-zoom-in|Zoom avant|pops|489|566|6929|35678bbefhhjlqpuqtyzzt
move-zoom-out|Zoom arrière|pops|0|547|6113|zzxwzupppmllhifdc99854
pop-large-bubble|Gros pop, bulle|pops|11|208|3237|zwspnkigjlhhdb98765443
pop-large-in|Gros pop|pops|11|112|2091|tzunmlhec9a98766555341
pop-large-out|Gros pop, qui part|pops|12|110|2288|mztnmjhfdba98765544332
pop-medium-bubble|Pop, bulle|pops|11|126|2319|zxtpmkifiiffcb97655433
pop-medium-in|Pop|pops|11|60|2021|5zxrokhfeca98765544331
pop-medium-out|Pop, qui part|pops|12|69|1675|4xzpmkhgdca98766544321
pop-small-bubble|Petit pop, bulle|pops|10|81|1843|yzvrolighhheca87655432
pop-small-in|Petit pop|pops|10|40|1557|0wztpmjhecb98765543321
pop-small-out|Petit pop, qui part|pops|11|51|1339|1lztnkgfedb87665444321
appear-burst|Éclatement|pops|10|1005|15659|zhffddba98765554534422
appear-dissolve|Disparition|pops|0|1150|13992|svzuqqpnonnkiihddca864
appear-flip-quick|Carte retournée, rapide|pops|155|178|3289|6acgjknntropllica73zc2
appear-flip-slow|Carte retournée, lente|pops|407|437|6002|48cfjlnnnqnllqigfa75zc
appear-materialise|Apparition|pops|26|1209|16890|6acfhkkkmorqrrstyuzkb7
appear-poof|Pouf|pops|26|620|7214|zytqnkiieedcb876555443
transform-deflate|Ballon qui se vide|pops|0|891|10465|quwzwuwyswttprtqqroqph
transform-empty|Eau qui s'en va|pops|3|952|12309|hvzrrsyssrqqpsrnrprukb
transform-fill|Verre qui se remplit|pops|3|1218|15425|lnuwqrvvottxzzuwrsprui
transform-grow|Ça grandit|pops|3|693|8163|adhgjgkknllnoputquttzn
transform-inflate|Ballon qui gonfle|pops|1|891|10426|krptprppzpoqqvppttswqg
transform-morph|Ça se transforme|pops|2|803|9674|cglqxtxuwvzxzyyvvyppkd
transform-shrink|Ça rétrécit|pops|0|604|7022|rzwzpwqpnqrnmlniiifhta
transform-stretch|Élastique|pops|0|599|7642|dionnpmrtmuytwwyvzyuzr
whoosh-fast-hard|Whoosh rapide, fort|whoosh|92|252|3679|4568belzzukgdb99775443
whoosh-fast-medium|Whoosh rapide|whoosh|96|252|3468|3579cgkuzxmlgee9965443
whoosh-fast-soft|Whoosh rapide, doux|whoosh|99|250|3386|3589ehntzxsrogeda87543
whoosh-medium-hard|Whoosh, fort|whoosh|201|550|6386|4589egqzyqjifba8765443
whoosh-medium-medium|Whoosh|whoosh|209|517|6328|3579bfjpvzrojhdb876654
whoosh-medium-soft|Whoosh, doux|whoosh|229|543|6382|456bditsuzvqmieb987443
whoosh-slow-hard|Whoosh lent, fort|whoosh|403|1016|11441|4588aehpzvrkfdaa886654
whoosh-slow-medium|Whoosh lent|whoosh|438|1002|11285|34579egmqzxmlgdb875543
whoosh-slow-soft|Whoosh lent, doux|whoosh|452|1049|11625|3569biosxzzvpjgca86643
swish-hard|Coup de vent, fort|whoosh|54|175|3314|47gkswzwoqoea855543332
swish-medium|Coup de vent|whoosh|76|201|3291|47chouxyzupgda76544433
swish-soft|Coup de vent, doux|whoosh|85|223|3374|68fiqruyztslghd9644443
zip-in-hard|Zip qui arrive, fort|whoosh|188|284|4207|355789cggggnnpzxe96543
zip-in-medium|Zip qui arrive|whoosh|233|349|4780|45789bfgfinpswzwf75544
zip-in-soft|Zip qui arrive, doux|whoosh|294|414|5592|44779bedihlnrnzzt96543
zip-out-hard|Zip qui part, fort|whoosh|11|199|3068|zuustohlgeicedaa987654
zip-out-medium|Zip qui part|whoosh|23|256|3644|yxzunmnmkkfhccabb86653
zip-out-soft|Zip qui part, doux|whoosh|32|307|3921|zvwpmpskhhdfdc98857642
swipe-fast-firm|Glissé rapide, net|whoosh|0|199|3428|zadmrupqloliifecc98742
swipe-fast-soft|Glissé rapide, doux|whoosh|0|206|3267|u9iuzxzturppmhhgdbb862
swipe-medium-firm|Glissé, net|whoosh|0|279|4300|z4agnrpnnllkkjfedba853
swipe-medium-soft|Glissé, doux|whoosh|0|293|4169|y7elrzzttvrrqmjigga873
swipe-slow-firm|Glissé lent, net|whoosh|0|414|5627|z59dkonlomlkjhghfeba84
swipe-slow-soft|Glissé lent, doux|whoosh|0|431|5760|z5cjovuwswtxpqmnjked75
reverse-whoosh-long-soft|Aspiration longue, douce|whoosh|1192|1353|15365|234457799cdfgjmprxzz85
reverse-whoosh-long-strong|Aspiration longue, forte|whoosh|1165|1358|15658|334565789cdghjjsuuxz64
reverse-whoosh-medium-soft|Aspiration, douce|whoosh|679|861|10315|3355677acdeijmquvza654
reverse-whoosh-medium-strong|Aspiration, forte|whoosh|682|836|10111|33446789ccggilovyzy664
reverse-whoosh-short-soft|Aspiration courte, douce|whoosh|336|509|6299|3355789cfhjltvzk885442
reverse-whoosh-short-strong|Aspiration courte, forte|whoosh|340|499|6410|3445689cffipstzw875443
faller-1s-soft|Descente 1 s, douce|montees|10|862|9050|zvqmjihgcccaa988766544
faller-1s-strong|Descente 1 s, forte|montees|15|880|9272|zyrlojhgeccbaa88766543
faller-2s-soft|Descente 2 s, douce|montees|11|1831|17914|ztqljjfdbba98877655554
faller-2s-strong|Descente 2 s, forte|montees|34|1882|18731|zwvqmjieecca9887766554
faller-4s-soft|Descente 4 s, douce|montees|70|3859|37622|zuopkhheddba9877656544
faller-4s-strong|Descente 4 s, forte|montees|10|3870|37575|zysnligeccaa9877565444
riser-1s-soft|Montée 1 s, douce|montees|982|1190|13431|3456799bcdhjmrsuwyzlb5
riser-1s-strong|Montée 1 s, forte|montees|984|1216|13782|3456788bcfjjmpruvzyg74
riser-2s-soft|Montée 2 s, douce|montees|1994|2189|24243|4456779bcdehiloqtuxzz9
riser-2s-strong|Montée 2 s, forte|montees|1978|2195|24377|3456779bccfijmmqrxyzt8
riser-4s-soft|Montée 4 s, douce|montees|3945|4184|45921|3546689abcehilmqttxzyy
riser-4s-strong|Montée 4 s, forte|montees|3977|4191|45651|34556789bcdfhhknrrywzt
impact-deep-firm|Gros choc, net|impacts|10|1145|15816|znlgedba98776554433332
impact-deep-hard|Gros choc, fort|impacts|10|1205|15803|zgfca98776554433322221
impact-deep-soft|Gros choc, doux|impacts|45|1276|16930|zsnjhfdca9876654443322
impact-heavy-firm|Choc lourd, net|impacts|11|300|4751|zvonjifbba876655433210
impact-heavy-hard|Choc lourd, fort|impacts|10|300|4253|zphechd987765544332210
impact-heavy-soft|Choc lourd, doux|impacts|18|320|4271|xzumlhfdab977554443210
impact-light-firm|Petit choc, net|impacts|11|99|2447|zzvpnjieccb98765332210
impact-light-hard|Petit choc, fort|impacts|10|87|2079|zvmjgb9877675543322110
impact-light-soft|Petit choc, doux|impacts|12|166|2667|zzrnkihfcca98665544321
impact-medium-firm|Choc, net|impacts|12|175|3295|zxqljijieca97665443211
impact-medium-hard|Choc, fort|impacts|10|162|3077|zpieaa9fb8655444322110
impact-medium-soft|Choc, doux|impacts|13|210|3029|uzomkhfdca887654443210
cinematic-drum-big|Tambour|impacts|11|2178|23497|znpjmkhggdecbaa8644322
cinematic-drum-massive|Tambour, géant|impacts|34|3335|36192|zxruonkmifccdc99654442
cinematic-metal-big|Métal|impacts|30|2115|24250|ztomnjiihefedca9852332
cinematic-metal-massive|Métal, géant|impacts|15|3220|35917|zwtqmklihgecdbb8744333
cinematic-slam-big|Porte qui claque|impacts|11|2225|23261|zoommhhgecedb998542332
cinematic-slam-massive|Porte qui claque, géante|impacts|84|3143|33143|zsqpnkihigfedca9864443
cinematic-thunder-big|Tonnerre|impacts|11|3813|39845|znnomhfccb998666775322
cinematic-thunder-massive|Tonnerre, géant|impacts|12|4939|52350|zvpmjhigfc975567665643
bass-808-long|Basse 808, longue|basses|11|2554|44617|zzyxwutsrqonmlkjihgfd8
bass-808-medium|Basse 808|basses|11|1469|24500|zzywvusrqonlkjihgfedb7
bass-808-short|Basse 808, courte|basses|11|683|11542|zzyxvutrqonlkjhgfedca4
bass-rumble-long|Grondement, long|basses|52|4679|51369|8kpvwttzqlgjkjkljhca74
bass-rumble-medium|Grondement|basses|17|2805|30723|btvrzxxvsgdfihhieca986
bass-rumble-short|Grondement, court|basses|3|1528|17235|orvzptosmjinioojeaa776
bass-sub-drop-long|Chute de basse, longue|basses|21|3909|64451|zyxwwvutsrqponmlkjifb7
bass-sub-drop-medium|Chute de basse|basses|21|2154|35651|zyxwwvutsrqponmlkjifb7
bass-sub-drop-short|Chute de basse, courte|basses|21|1175|19723|zyxwwvutsrqponmlkjifb7
boom-drop-medium|Boum qui descend|basses|52|3441|52001|zsnjhhecabab7776555443
boom-drop-soft|Boum qui descend, doux|basses|19|2905|47388|ztojkiddccb89666666444
boom-drop-strong|Boum qui descend, fort|basses|95|4293|65760|zvsmkjfddabb8765544444
boom-hit-medium|Boum|basses|38|1301|16078|zsonmghcbcb79875534333
boom-hit-soft|Boum, doux|basses|31|1020|12856|zxvqjihedc877665345432
boom-hit-strong|Boum, fort|basses|47|1693|18909|zrllkjgdeb888765543333
money-card-tap|Paiement par carte|argent|113|274|5185|z30000000dddddddddddc7
money-coin-drop|Pièce qui tombe|argent|10|681|11204|zkgfshfnfhbeb9b9a98764
money-coin-spin|Pièce qui tourne|argent|1672|2065|33756|bdcdceggghjjjhokpnzcb6
money-coin-stack|Pièces empilées|argent|0|865|17213|x92100zk52000za3100ys6
money-coins-pour|Pluie de pièces|argent|0|1125|15182|qwzuqwupwortin6lq5ll43
money-notes|Billets comptés|argent|0|808|14314|z5yc3u7yg4u8sc3v92z7y9
money-register|Caisse|argent|93|912|15785|znjihfedcaqe8665544333
notification-alert-clear|Alerte, claire|alertes|0|657|10587|upmztplhecbaa998765442
notification-alert-soft|Alerte, douce|alertes|0|458|7482|yrlixzsnjgfdca97655432
notification-attention-clear|Attention, claire|alertes|0|548|9212|zwspmjhfdca98776554432
notification-attention-soft|Attention, douce|alertes|0|328|5152|xqid865544dzqifd972221
notification-error-clear|Erreur, claire|alertes|0|905|13332|vqozupnkhfdca987655443
notification-error-soft|Erreur, douce|alertes|0|567|8418|uojgzvtokhfdba87665442
notification-failure-deflate|Raté, ballon|alertes|2|541|6387|zzywwxttpnlojmkeeca873
notification-failure-fall|Raté, cloches|alertes|0|1318|21466|vszvrokigecb9876654433
notification-failure-knock|Raté, toc toc|alertes|0|318|4942|wmf977443oznf956644421
notification-failure-low|Raté, grave|alertes|0|703|9919|ztpmkigedca98876554443
notification-failure-minor|Raté, triste|alertes|0|748|10411|vrnzvqyvrnjfdb98765442
notification-failure-pluck|Raté, corde|alertes|0|319|5048|uogd9664ztkgba86444321
notification-failure-thud|Raté, bonk|alertes|0|982|13162|zrnljhfdcba98766554433
notification-failure-wobble|Raté, womp|alertes|0|535|8070|zuspkjeedbbb9866554432
notification-message-in-clear|Message reçu, clair|alertes|41|607|9891|5zxtspljhfdba987654432
notification-message-in-soft|Message reçu, doux|alertes|46|423|6942|52zvtqmihfeca987655432
notification-message-out-clear|Message envoyé, clair|alertes|52|568|8546|76zvroligedba876654432
notification-message-out-soft|Message envoyé, doux|alertes|61|283|4510|56443zsomkhfba98765431
notification-success-bubble|Réussi, bulle|alertes|45|636|10526|7urpztqnkhfdba97665442
notification-success-chime|Réussi, cloches|alertes|0|963|17216|yszyvqnjhfdba987655433
notification-success-clear|Réussi, clair|alertes|0|606|9998|uozuyxrpljhdc997664442
notification-success-ding-ding|Bonne réponse|alertes|0|987|17022|zvuvpnmljhfca865444433
notification-success-fanfare|Ta-da|alertes|0|524|8798|xtokhhzusokhdb99766542
notification-success-flourish|Réussi, envolée|alertes|0|535|7751|qursxtzttsmifeb9875442
notification-success-pluck|Réussi, corde|alertes|0|1161|18535|vszvrpligeca9876654433
notification-success-soft|Réussi, doux|alertes|0|530|8014|yrlzrpztnjhfda98765432
notification-success-sparkle|Réussi, étincelles|alertes|0|632|12498|tywwxzwsokigdc98765443
notification-success-warm|Réussi, chaud|alertes|0|680|10667|vxzvrmihfdba9987655442
tone-ding-high|Ding aigu|magie|0|812|13932|zxrokigecba98765544333
tone-ding-low|Ding grave|magie|0|1140|19411|zuqnkigdcba87765544333
tone-ding-mid|Ding|magie|0|1064|18306|ztqmjhfdca987765544333
tone-step-1|Note 1|magie|0|513|7628|zwvqnligedba9876654432
tone-step-2|Note 2|magie|0|445|6768|zusromjhfdba9876654432
tone-step-3|Note 3|magie|0|403|6403|ztpomkigecba9876554432
tone-step-4|Note 4|magie|0|372|5630|ztpnlihfdba98766554431
tone-step-5|Note 5|magie|0|347|5252|zwspmkihecba9876654431
shimmer-long-bright|Paillettes longues, vives|magie|10|2072|28183|zojhimijc8hcid75588536
shimmer-long-soft|Paillettes longues, douces|magie|10|1923|28457|zjgcecdahg965bded89973
shimmer-long-sparkle|Paillettes longues, magiques|magie|10|1854|21854|zhillffcigeeegcdccb574
shimmer-medium-bright|Paillettes, vives|magie|11|1109|16227|zqmjhfedfcedb976595864
shimmer-medium-soft|Paillettes, douces|magie|11|1130|17282|zrpjffeba8cb86b9878753
shimmer-medium-sparkle|Paillettes, magiques|magie|11|1105|13699|zljhhphgghgddcb9654438
shimmer-short-bright|Paillettes courtes, vives|magie|13|511|7415|zqliiiijgdbfca97665432
shimmer-short-soft|Paillettes courtes, douces|magie|12|478|7853|zsokjigfdba98776655432
shimmer-short-sparkle|Paillettes courtes, magiques|magie|12|530|6881|znilhjffec98cifa655462
celebration-applause-big|Applaudissements|fete|0|4577|74658|qpvquvzturrqrtvurpg753
celebration-applause-small|Applaudissements, légers|fete|0|2938|47163|ooprtkyuuvrunzvnnlrcja
celebration-confetti|Confettis|fete|166|2050|36814|pyzwsxqpmmkjigfgba8864
celebration-fireworks|Feu d'artifice|fete|989|3334|47975|abbcdfzoqkiggdaa976554
celebration-popper|Cotillon|fete|10|953|14022|zfeddba998776655544332
click-button-firm|Bouton, net|clics|9|20|1117|00zwpojiec988654432110
click-button-medium|Bouton|clics|9|17|1110|00zyxrnggdc98755432110
click-button-soft|Bouton, doux|clics|9|16|1071|00nzqpoihba89444421110
click-clap-firm|Clap, net|clics|9|149|2379|zsca887766555444333332
click-clap-medium|Clap|clics|10|166|2660|zwfcba9986766555544433
click-clap-soft|Clap, doux|clics|10|177|2926|zqkdb99887656544443332
click-clip-firm|Pince, nette|clics|9|56|1983|szrkifdca9876655443332
click-clip-medium|Pince|clics|9|49|1370|mzpjgdca98775554333321
click-clip-soft|Pince, douce|clics|9|46|1435|4zqlhfdca8766544433321
click-hover-firm|Survol, net|clics|9|15|1067|006zphb997555433321110
click-hover-medium|Survol|clics|8|14|1086|000zwidba9755543322110
click-hover-soft|Survol, doux|clics|7|14|607|000zwljccbb85653222100
click-latch-firm|Poussoir, net|clics|21|38|1538|08dba875zqifa854id9531
click-latch-medium|Poussoir|clics|21|38|1539|0bdcd967zwkgc975mhb641
click-latch-soft|Poussoir, doux|clics|11|38|1538|0dfdca87zmg97432jd8531
click-mouse-firm|Souris, nette|clics|9|94|2508|zpf953211000000000pc63
click-mouse-medium|Souris|clics|9|92|2486|zpga53211000000000rf73
click-mouse-soft|Souris, douce|clics|9|99|2424|zne6311000000000000pc3
click-rocker-firm|Interrupteur, net|clics|21|46|1589|irb531vzxuljfc98764431
click-rocker-medium|Interrupteur|clics|21|45|1585|2pa531nzusmheca8654431
click-rocker-soft|Interrupteur, doux|clics|21|40|1562|0qd6321lzvljheb8654321
click-snap-firm|Claquement de doigts, net|clics|15|125|2359|bzqhc97767656554333432
click-snap-medium|Claquement de doigts|clics|15|128|2361|azpia88766655443433333
click-snap-soft|Claquement de doigts, doux|clics|15|148|2538|azqeb88865555455334322
click-tap-firm|Doigt sur écran, net|clics|9|24|1145|0gzvqkhgeca87655443210
click-tap-medium|Doigt sur écran|clics|9|22|1117|00rztojfeca97765443211
click-tap-soft|Doigt sur écran, doux|clics|9|16|1082|009nzvrjjdeb9956432110
click-toggle-firm|Bascule, nette|clics|31|44|1600|0rg963211000zsiea75431
click-toggle-medium|Bascule|clics|31|42|1594|0sha63211000zzphd96531
click-toggle-off-firm|Éteindre, net|clics|35|54|2059|pnc74211000zwmhda75432
click-toggle-off-medium|Éteindre|clics|35|51|1583|qpc632100000zypida7642
click-toggle-off-soft|Éteindre, doux|clics|40|52|1573|mr942110000000zrnba641
click-toggle-on-firm|Allumer, net|clics|25|38|1586|0oic753211ztmgc9764321
click-toggle-on-medium|Allumer|clics|25|34|1083|0rlea643211zzsiea76421
click-toggle-on-soft|Allumer, doux|clics|30|38|1594|0sh9532110000zqhc96431
click-toggle-soft|Bascule, douce|clics|37|46|1598|6qc63210000000zqhb7531
mechanical-latch-heavy|Loquet, lourd|clics|78|191|3485|7cefdecazvpjeda9754321
mechanical-latch-light|Loquet, léger|clics|52|112|2485|7cffgjfexzumheb9765431
mechanical-lock-heavy|Serrure, lourde|clics|331|464|10452|h621hb31fc411cezxjd963
mechanical-lock-light|Serrure, légère|clics|210|293|6799|i721ic41gd411dfzujc854
mechanical-ratchet-heavy|Cran, lourd|clics|0|532|13503|z71yx41z51ya2ws51y71xb
mechanical-ratchet-light|Cran, léger|clics|0|398|10539|z7xc2w5yp3w71w6vh2w7ud
mechanical-shutter-heavy|Photo, lourde|clics|10|184|2983|zqheb87666655ttid97531
mechanical-shutter-light|Photo, légère|clics|10|110|1950|zxlgcb98876tnieb975431
mechanical-slider-heavy|Tiroir, lourd|clics|615|734|9283|eimpruvuywvsvtqmjfzka5
mechanical-slider-light|Tiroir, léger|clics|424|439|5673|7abiegfghiijlhhfeeca7z
mechanical-switch-heavy|Levier, lourd|clics|21|99|2751|jgbzumheb9876655433210
mechanical-switch-light|Levier, léger|clics|10|32|1089|0ljfdaxzskiddb85432110
keyboard-letter-firm|Touche, nette|telephone|9|81|2561|jzwkc8532111000000pl62
keyboard-letter-medium|Touche|telephone|9|83|2536|kzwib74321100000001l82
keyboard-letter-soft|Touche, douce|telephone|9|89|2422|izsfa63211100000000i92
keyboard-return-firm|Touche Entrée, nette|telephone|9|90|2530|jzvu95321100000000uhp2
keyboard-return-medium|Touche Entrée|telephone|9|100|2979|kzsia5321100000000nol2
keyboard-return-soft|Touche Entrée, douce|telephone|9|106|2973|izrd853110000000000mg3
keyboard-space-firm|Barre Espace, nette|telephone|9|116|2973|kztc742110000000000sn4
keyboard-space-medium|Barre Espace|telephone|9|103|2785|kzrib74221100000000nf3
keyboard-space-soft|Barre Espace, douce|telephone|9|116|2884|izse742110000000000kh3
keyboard-typing-quick-long|Clavier rapide, long|telephone|0|3152|64768|uwtvwvvwzvwvwuuvvukxvu
keyboard-typing-quick-medium|Clavier rapide|telephone|0|1656|35337|urxxitrzxwxkttgyuswwv9
keyboard-typing-quick-short|Clavier rapide, court|telephone|0|730|15741|y1x2v1y9i1x3v3izfjxk0b
keyboard-typing-steady-long|Clavier, long|telephone|0|3076|48878|xhxwituvxzkxuhvwyvvgvy
keyboard-typing-steady-medium|Clavier|telephone|0|1532|22355|xj0z70xijwi0yj0xk1xiwh
keyboard-typing-steady-short|Clavier, court|telephone|0|788|12284|zj70y6j000ivh400yxlwra
phone-keypad|Numéro composé|telephone|0|1116|18048|zzylyyxmyyrxyygyyy4yyy
phone-ring-classic|Vieux téléphone|telephone|0|2906|53871|zyyyxyyxg621yxwxwxwxj6
phone-ring-modern|Sonnerie|telephone|0|2079|32950|zwusqukd864vxtupunfa74
phone-vibrate-hand|Vibreur en main|telephone|0|344|8463|tyzzzzzzzzzzzzzzzzzzv8
phone-vibrate-table|Vibreur sur la table|telephone|0|1116|18845|qvysszrp90000brtrqqsuu
digital-blip-clear|Bip, clair|bugs|11|163|3326|zxtqnkigecba9876554431
digital-blip-subtle|Bip, discret|bugs|11|137|3017|zyuroligedba9876554431
digital-breach|Alarme|bugs|0|924|15918|yyzzzzquxwxxxxbwwwwwww
digital-corrupt|Données abîmées|bugs|0|649|10537|sttsuuvtsuzyvrustutu2w
digital-decrypt|Code trouvé|bugs|659|1262|25249|ikljmjhkjhjspzvrnligea
digital-denied|Accès refusé|bugs|0|350|6507|zzzzzzzzz400mxxxxxxxxc
digital-glitch-clear|Glitch, clair|bugs|18|240|5279|zzz6yxxcwww1uuu0sssrrk
digital-glitch-subtle|Glitch, discret|bugs|20|164|3765|zzzzw1yxxxt1wwww30vurh
digital-hacker|Hacker|bugs|0|1569|33750|kop9nxqp9opq9ryqokz9qw
digital-interference|Interférences|bugs|0|866|19060|zzzzzzzzzzrzzzzzzrzzzx
digital-power-down|Ça s'éteint|bugs|0|882|11791|zvtrqpnmljihfedba98654
digital-power-up|Ça s'allume|bugs|0|1131|17868|ziklmnoopppqqrrssttgcc
digital-process-clear|Calcul, clair|bugs|71|1098|17028|2u0xy1utttzzyttruxp0i9
digital-process-subtle|Calcul, discret|bugs|93|1119|12253|2wyzzrruuvvyyttwwtrl46
digital-radio|Radio|bugs|0|1625|18455|npsywtqolnswvwzvtwtpjb
digital-scan-clear|Scan, clair|bugs|0|837|10706|krxuvxqyytzuwyqyxtumfc
digital-scan-subtle|Scan, discret|bugs|0|841|10835|pqtyxnwywpyytrzyrsuqe8
digital-scramble|Texte brouillé|bugs|0|955|22371|rrxxspwuxvzyyxxvvvwwtv
digital-signal-drop|Coupure|bugs|0|793|12215|tttttttttttttuzlgc9654
digital-static|Neige télé|bugs|0|646|7769|ntqoopntpqoporoqpsnzkg
data-bar-grow|Barre qui monte|chiffres|328|350|4890|6acghlklknonokkghfa7z7
data-chart-reveal|Graphique|chiffres|7|833|10295|6adnoqppsrrzsqsppriea7
data-countup-long|Compteur qui monte, long|chiffres|0|2219|40990|v0uzxyzyxxyxxxxtvtwv0n
data-countup-medium|Compteur qui monte|chiffres|0|1222|23358|z00wxayyzxywxxwxv6w00q
data-countup-short|Compteur qui monte, court|chiffres|0|621|11280|z000yx0x1yz9x2v1v3000r
data-decrease-long|Compteur qui descend, long|chiffres|0|2221|41439|v0vvuuvwstuuwvwvxyzu0p
data-decrease-medium|Compteur qui descend|chiffres|0|1221|23382|v00xw9yzyvyuyxxzx9w00r
data-decrease-short|Compteur qui descend, court|chiffres|0|620|11266|v100ox0y1yv9z3y1x3000s
data-number-land|Chiffre posé|chiffres|11|233|4460|ztmhecba98776655544432
data-progress-long|Progression, longue|chiffres|8|1976|22834|qpfqtujsrtvvvtwwztxuwy
data-progress-short|Progression, courte|chiffres|7|992|11683|padcrdtdwewgttfuuguuzn
data-tick|Tic|chiffres|8|18|1117|0zuqojifcba87665432210
time-alarm|Réveil|temps|0|2314|45418|txxyyyyyyzzzyzyxyvsg84
time-clock|Horloge|temps|0|3037|9099|z000000y000000z000000z
time-clock-fast|Horloge pressée|temps|0|2534|13674|y000y000z2000z000z000z
time-countdown|Compte à rebours|temps|0|3604|22401|yq0000yt0000yu0000zvrn
time-stopwatch|Chronomètre|temps|0|1628|18507|z0k40k10k0k80k10k0kf0x
time-timer|Minuteur|temps|139|1102|20744|zmpnmhbbcba85666533333
writing-chalk-draw|Craie, qui dessine|ecriture|0|1008|11810|zjorrqmkg30vbilnrpmoga
writing-chalk-tick|Craie, qui coche|ecriture|165|238|3960|snmqoix9fcoqpsvzvvnhg5
writing-chalk-write|Craie, qui écrit|ecriture|0|1372|19850|xtxvxsqxvtvsuy900vzvzu
writing-eraser|Gomme|ecriture|0|764|10721|qyupyqqzmwxpxspwltuswy
writing-highlighter|Surligneur|ecriture|0|381|5190|wbhjnnuuyzswwxzurrmhe9
writing-marker-draw|Feutre, qui dessine|ecriture|0|1063|13035|wjstvwpkb2waisvxzywqnb
writing-marker-tick|Feutre, qui coche|ecriture|150|243|3966|llurpjobekospxrzqpnid4
writing-marker-write|Feutre, qui écrit|ecriture|0|1341|20115|vnweplzvnwuqyerm00ktos
writing-pen-draw|Stylo, qui dessine|ecriture|0|1269|14663|rswwnb0rkquvqg40umxzsj
writing-pen-tick|Stylo, qui coche|ecriture|155|242|3856|nmtutnrdglquuyzwtuujf7
writing-pen-write|Stylo, qui écrit|ecriture|0|1328|20642|xkvtpltzvsk00nvnkuotlu
writing-pencil-draw|Crayon, qui dessine|ecriture|0|1448|16858|snruuoj40tmuzqm8tbmpuv
writing-pencil-tick|Crayon, qui coche|ecriture|157|242|3839|mmorvgo9gimotzwssuohd5
writing-pencil-write|Crayon, qui écrit|ecriture|0|1191|16380|pomrmzwjuq3000qwhlslqq
writing-scribble|Gribouillis|ecriture|0|997|16337|lrqrtpunnosmnlnznnnmmp
writing-wipe|Tableau effacé|ecriture|1|736|9391|gnsvzzwtnh6hlqxzyysrmd
foley-card-slide|Carte, glissée|objets|0|362|4815|9djkmpwxuyxwyzvrrqjic6
foley-card-touch|Carte, posée|objets|10|50|1360|0zwlgfca9a966554432210
foley-fabric-slide|Tissu, glissé|objets|6|440|6085|48adjgmqvzryrwvqlldc94
foley-fabric-touch|Tissu, posé|objets|22|265|4798|ezwrljgaigbcd9a0510002
foley-glass-slide|Verre, glissé|objets|2|645|8641|afkmrwwzyxvxxtupkea654
foley-glass-touch|Verre, posé|objets|11|470|9604|ztqnkigecba88765544333
foley-paper-slide|Papier, glissé|objets|6|492|5983|6aeilprtttrzwsrumoheb5
foley-paper-touch|Papier, posé|objets|22|310|5732|pzymusghahfcc698905434
foley-plastic-slide|Plastique, glissé|objets|6|407|5209|57bglmowvyzwtrsoqggc74
foley-plastic-touch|Plastique, posé|objets|10|79|2477|wzwtrnjgecd98766544321
foley-wood-slide|Bois, glissé|objets|10|585|7102|7aekmptuxwxzxzzsupjfe6
foley-wood-touch|Bois, posé|objets|12|128|2503|yzxqnkigdcba8776544321
props-book-close|Livre fermé|objets|52|204|3402|jniheztkhddc9886666421
props-box-open|Carton ouvert|objets|0|688|9355|agjjkfzg73214bgkmiewa5
props-doorbell|Sonnette|objets|0|1712|27139|zpmigeyvtnjgeca8765443
props-drip|Goutte d'eau|objets|0|1417|17764|zg974zqe96xrf964xqd954
props-page-turn|Page tournée|objets|0|540|7683|jrqbjjjmtlrolffeazmf84
props-scissors|Ciseaux|objets|158|190|2964|4567789aacddikojkmzn94
props-shop-bell|Clochette de boutique|objets|0|1415|21985|xzyvuuroookhjeea876443
props-splash|Plouf|objets|13|673|9765|zsljfbh9gbf74ec311d4c8
props-tape|Scotch|objets|0|608|9047|fhikjpnllonqovrrrsvzo9
props-zip|Fermeture éclair|objets|0|611|7357|prqwvtutyuvsytsuvvzwvp
sting-airy-long|Logo aérien, long|logos|861|4649|64090|48enzvqinjgdaa99766654
sting-airy-short|Logo aérien, court|logos|148|3140|45875|vzpmkiffedca9899987665
sting-bold-long|Logo puissant, long|logos|1041|2627|30225|3468behmzuoiffb9765443
sting-bold-short|Logo puissant, court|logos|304|1708|19817|5bhyztqlkgdcb986644433
sting-bright-long|Logo brillant, long|logos|919|3206|49333|456667zrkkdgfffd685863
sting-bright-short|Logo brillant, court|logos|139|1530|23081|6zyxvqmnlfdbb887655443
sting-minimal-long|Logo simple, long|logos|797|2222|26518|466aegkzxokfdb86986533
sting-minimal-short|Logo simple, court|logos|100|1263|16628|pzxppkhgedaaa876544432
sting-playful-long|Logo joueur, long|logos|871|2028|32897|iikgegebeztojfdb986543
sting-playful-short|Logo joueur, court|logos|131|1237|20143|fhzsomlhgeca9876554332
sting-tech-long|Logo tech, long|logos|926|4357|69910|fhikzsliiihdaaaa965555
sting-tech-short|Logo tech, court|logos|155|3143|49809|jzoigfffedb98888876544
sting-warm-long|Logo chaleureux, long|logos|782|2476|28835|cgjjkkvzrnjgdbb8765433
sting-warm-short|Logo chaleureux, court|logos|107|1672|21991|izwrrliffdb98876554433`.split('\n').map(l => { const [id, nom, rayon, avance, ms, octets, onde] = l.split('|'); de += +octets; return [id, { nom, rayon, avance: avance / 1000, duree: ms / 1000, de: de - octets, a: de, onde }]; }));
