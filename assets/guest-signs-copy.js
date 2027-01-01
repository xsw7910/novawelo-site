/* The words printed on the free guest signs, in the four sign languages. Nothing is translated at run
   time: what a host types is printed as typed. The checkout tasks are those of the checkout generator
   (tests/signs.test.cjs holds the two together). */
(function(root){
  const copy={
  en:{
    name:'English',sample:'Lakeview Cottage',
    titles:{welcome:'Welcome',wifi:'Wi-Fi',rules:'House Rules',parking:'Parking',checkout:'Checkout',emergency:'Emergency Info'},
    welcome:'We’re so glad you’re here. Make yourself at home and enjoy your stay.',
    wifi:{scan:'Scan to connect',how:'Point your phone’s camera at the code and tap the link.',network:'Network',password:'Password'},
    rules:{smoking:'No smoking indoors',parties:'No parties or events',pets:'No pets',guests:'Registered guests only',shoes:'Please take off your shoes inside',quiet:'Quiet hours: {from} to {to}'},
    rules_end:'Thank you for looking after our home.',
    parking:{assigned:'Please park only in the space described here',block:'Please keep the driveway clear for neighbors',lock:'Lock your car and take your valuables with you'},
    parking_sample:['Park in the gravel spot on the left of the driveway','One vehicle only. More parking on Shore Road'],
    checkout_by:'Please check out by',
    tasks:['Return keys to the designated location','Check for personal belongings','Turn off lights and unattended appliances','Close windows and lock the door','Put used towels in the designated area','Place rubbish in the designated bins'],
    checkout_end:'Thank you for staying with us!',
    emergency:{number:'Emergency number',address:'This address',host:'Your host',notes:'Good to know',advice:'In an emergency, call first and give this address.'},
    made:'Made with NovaWelo · novawelo.novaaistudio.ca'
  },
  fr:{
    name:'Français',sample:'Chalet du Lac',
    titles:{welcome:'Bienvenue',wifi:'Wi-Fi',rules:'Règlement intérieur',parking:'Stationnement',checkout:'Départ',emergency:'Urgences'},
    welcome:'Nous sommes ravis de vous accueillir. Faites comme chez vous et profitez de votre séjour.',
    wifi:{scan:'Scannez pour vous connecter',how:'Pointez l’appareil photo de votre téléphone vers le code, puis touchez le lien.',network:'Réseau',password:'Mot de passe'},
    rules:{smoking:'Interdiction de fumer à l’intérieur',parties:'Pas de fêtes ni d’événements',pets:'Animaux non admis',guests:'Réservé aux voyageurs inscrits à la réservation',shoes:'Merci d’enlever vos chaussures à l’intérieur',quiet:'Heures calmes : de {from} à {to}'},
    rules_end:'Merci de prendre soin de notre logement.',
    parking:{assigned:'Merci de vous garer uniquement à l’emplacement indiqué ici',block:'Merci de laisser l’allée libre pour les voisins',lock:'Verrouillez votre voiture et emportez vos objets de valeur'},
    parking_sample:['Garez-vous sur l’emplacement en gravier, à gauche de l’allée','Un seul véhicule. Autres places sur Shore Road'],
    checkout_by:'Merci de libérer le logement avant',
    tasks:['Remettre les clés à l’endroit indiqué','Vérifier que vous n’oubliez aucun effet personnel','Éteindre les lumières et les appareils électriques laissés sans surveillance','Fermer les fenêtres et verrouiller la porte','Déposer les serviettes utilisées à l’endroit indiqué','Déposer les déchets dans les bacs prévus à cet effet'],
    checkout_end:'Merci d’avoir séjourné chez nous!',
    emergency:{number:'Numéro d’urgence',address:'Cette adresse',host:'Votre hôte',notes:'Bon à savoir',advice:'En cas d’urgence, appelez d’abord et donnez cette adresse.'},
    made:'Créé avec NovaWelo · novawelo.novaaistudio.ca'
  },
  es:{
    name:'Español',sample:'Casa del Lago',
    titles:{welcome:'Bienvenidos',wifi:'Wi-Fi',rules:'Normas de la casa',parking:'Estacionamiento',checkout:'Salida',emergency:'Emergencias'},
    welcome:'Nos alegra mucho recibirles. Siéntanse como en casa y disfruten de su estancia.',
    wifi:{scan:'Escanea para conectarte',how:'Apunta al código con la cámara del teléfono y toca el enlace.',network:'Red',password:'Contraseña'},
    rules:{smoking:'No fumar en el interior',parties:'Sin fiestas ni eventos',pets:'No se admiten mascotas',guests:'Solo huéspedes registrados',shoes:'Quítate los zapatos al entrar, por favor',quiet:'Horas de silencio: de {from} a {to}'},
    rules_end:'Gracias por cuidar de nuestra casa.',
    parking:{assigned:'Estaciona solo en el lugar indicado aquí',block:'Deja libre la entrada para los vecinos',lock:'Cierra el coche y llévate los objetos de valor'},
    parking_sample:['Estaciona en la zona de grava, a la izquierda de la entrada','Solo un vehículo. Hay más sitio en Shore Road'],
    checkout_by:'Hora límite de salida',
    tasks:['Devolver las llaves al lugar indicado','Comprobar que no quedes con objetos personales olvidados','Apagar las luces y los electrodomésticos que queden sin supervisión','Cerrar las ventanas y la puerta con llave','Dejar las toallas usadas en el lugar indicado','Depositar la basura en los contenedores indicados'],
    checkout_end:'¡Gracias por alojarte con nosotros!',
    emergency:{number:'Número de emergencias',address:'Esta dirección',host:'Tu anfitrión',notes:'Información útil',advice:'En una emergencia, llama primero y da esta dirección.'},
    made:'Creado con NovaWelo · novawelo.novaaistudio.ca'
  },
  de:{
    name:'Deutsch',sample:'Ferienhaus am See',
    titles:{welcome:'Willkommen',wifi:'WLAN',rules:'Hausregeln',parking:'Parken',checkout:'Abreise',emergency:'Notfall'},
    welcome:'Schön, dass Sie da sind. Fühlen Sie sich wie zu Hause und genießen Sie Ihren Aufenthalt.',
    wifi:{scan:'Scannen und verbinden',how:'Richten Sie die Kamera Ihres Smartphones auf den Code und tippen Sie auf den Link.',network:'Netzwerk',password:'Passwort'},
    rules:{smoking:'Rauchen im Haus ist nicht erlaubt',parties:'Keine Partys oder Veranstaltungen',pets:'Keine Haustiere',guests:'Nur angemeldete Gäste',shoes:'Bitte ziehen Sie drinnen die Schuhe aus',quiet:'Ruhezeit: {from} bis {to}'},
    rules_end:'Danke, dass Sie gut auf unser Zuhause achten.',
    parking:{assigned:'Bitte parken Sie nur auf dem hier beschriebenen Platz',block:'Bitte halten Sie die Einfahrt für die Nachbarn frei',lock:'Schließen Sie das Auto ab und nehmen Sie Wertsachen mit'},
    parking_sample:['Parken Sie auf dem Kiesplatz links neben der Einfahrt','Nur ein Fahrzeug. Weitere Plätze an der Shore Road'],
    checkout_by:'Bitte reisen Sie ab bis',
    tasks:['Schlüssel am vereinbarten Ort hinterlegen','Prüfen, ob alle persönlichen Gegenstände mitgenommen wurden','Licht und unbeaufsichtigte Geräte ausschalten','Fenster schließen und Tür abschließen','Benutzte Handtücher am vorgesehenen Ort ablegen','Abfall in den vorgesehenen Behältern entsorgen'],
    checkout_end:'Vielen Dank für Ihren Aufenthalt!',
    emergency:{number:'Notrufnummer',address:'Diese Adresse',host:'Ihr Gastgeber',notes:'Gut zu wissen',advice:'Im Notfall zuerst anrufen und diese Adresse nennen.'},
    made:'Erstellt mit NovaWelo · novawelo.novaaistudio.ca'
  }
  };
  if(typeof module==='object'&&module.exports)module.exports=copy;else root.NovaSignCopy=copy;
})(typeof window==='undefined'?globalThis:window);
