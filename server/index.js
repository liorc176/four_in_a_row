let http = require('http');
let url = require('url');
let api = require('./api');



let port=3000;
http.createServer((req, res) => {
    if (req.method != "GET") {
        res.writeHead(204);
        res.end();
        return;
    }
    
    let parsedUrl = url.parse(req.url, true);
    let q = parsedUrl.query;
    let path = parsedUrl.pathname;
    if(path.startsWith("/api/")){
        path = path.substring(5);
        if(!api.hasOwnProperty(path)){
            res.writeHead(400);
            res.end();
            return;
        }
        api[path](req, res , q);
    }
    
        
    
}).listen(port,()=>{console.log("server is now listening to port "+port);})