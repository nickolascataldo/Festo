/* FESTO SPRING PHOTOS · real photos from Unsplash (free licence, served by their CDN) for the shop and the recipes, where people need to see the real thing.
   SpringPhoto(name, w, h) → address. SpringPhoto.img(name, w, h, attrs) → <img>. Shop items use their own id (pc01, pd05...). */
(function (global) {
  'use strict';
  var P = {
    pc01: '1527192250228-1ece59813102', pc02: '1555036802-ded42283445c', pc03: '1762154057377-cc9d3dd6900c', pc04: '1543076447-215ad9ba6923', pc05: '1518061124653-4b85d51931f1', pc06: '1713881842156-3d9ef36418cc', pc07: '1782386963665-b83ce1d6752e',
    pc08: '1795169389199-767ecec2ff6b', pc09: '1676716105765-e19fe6a01851', pc10: '1643016087636-69ebfe9c6450', pc11: '1609347993146-2a0638758bcc', pc12: '1517472292914-9570a594783b', pc13: '1624028409599-ba168bfd6586', pc14: '1544816155-12df9643f363',
    pk01: '1759779460052-4d8d91dc7546', pk02: '1510832842230-87253f48d74f', pk03: '1416339411116-62e1226aacd8', pk04: '1466692476868-aef1dfb1e735', pk05: '1766418393788-dc829192ab5f', pk06: '1606945292434-f0fc0fcdd1d3', pk07: '1588033771114-270c4e0c12e2',
    pk08: '1633594308237-3dcfa56b4e69', pk09: '1775780307681-3340157a1d26', pk10: '1505129039666-fd1461c14ce5', pk11: '1612293905607-b003de9e54fb', pk12: '1596554817336-19fbecb23705', pk13: '1745432856079-f32c88736fb2', pk14: '1605013547371-ef7daddac14e',
    pd01: '1602285415607-faa4007a0bca', pd02: '1716452753565-27323323ba8a', pd03: '1676903740811-f9995891fa94', pd04: '1513625047154-f390b1b0df20', pd05: '1780466744190-07448364d432', pd06: '1785803561569-5accfde1b3aa', pd07: '1485955900006-10f4d324d411',
    pd08: '1758810741067-c20b49078b10', pd09: '1706890364395-92c236173d68', pd10: '1692064702329-7b7080ef1541', pd11: '1758471995315-edfb0e774b08', pd12: '1530264227044-6699bc857cf6', pd13: '1629949009765-40fc74c9ec21', pd14: '1484950086500-7778c02c72b9',
    pf01: '1612706965205-7570f423e339', pf02: '1759530539862-5f8ce627d930', pf03: '1691242720281-9269de4d9f86', pf04: '1605553961513-d3fd404f508b', pf05: '1604400247036-e0b38afce25c', pf06: '1590166774851-bc49b23a18fe', pf07: '1558234469-50fc184d1cc9',
    pf08: '1587049352851-8d4e89133924', pf09: '1555748663-9f016d2c0b0a', pf10: '1533792344354-ed5e8fc12494', pf11: '1613645540553-d98859ffeec5', pf12: '1717182388352-d6962b0cb219', pf13: '1569864358642-9d1684040f43', pf14: '1584473457406-6240486418e9',
    market: '1526399743290-f73cb4022f48', tulips: '1615122661921-f83d0b695f58', tablet: '1586718520704-f7f9db04b8c0', picnic: '1648405746518-136226e83eda', lemonloaf: '1534353875273-b5887cc1abf5', shortcake: '1627308595171-d1b5d67129c4', peasoup: '1594756202469-9ff9799b2e4e',
    asparagus: '1654712896411-c523caae0fc8', lemonpasta: '1626238584865-319a8f03260d', radish: '1593026122758-19bebc625104', lemonade: '1622575464646-c3c26ee5a3db', carrotcake: '1676300186098-9b5ae9916e3c'
  };
  global.SpringPhoto = function (n, w, h) { return 'https://images.unsplash.com/photo-' + (P[n] || P.tulips) + '?auto=format&fit=crop&q=75&w=' + w + (h ? '&h=' + h : ''); };
  global.SpringPhoto.names = P;
  global.SpringPhoto.img = function (n, w, h, o) { var U = global.SpringPhoto; return global.Festo.dom.h('img', Object.assign({ src: U(n, w, h), srcset: U(n, w, h) + ' 1x, ' + U(n, w * 2, h * 2) + ' 2x', width: w, height: h, alt: '', loading: 'lazy', decoding: 'async' }, o || {})); };
})(window);
