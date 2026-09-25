// CloudFront Function (viewer-request) for the website behaviour.
//
// The site is a single-page app: any path without a file extension (e.g. /work/my-project)
// is an application route and must be served the SPA shell. Rewriting the URI here means
// S3 never sees a request for a key that does not exist, so there is no 403/404 to mask
// and the cache key becomes /index.html for every route.
//
// Paths that look like files (/assets/app-abc123.js, /robots.txt, /media/x.mp4) pass through.
function handler(event) {
  var request = event.request;
  var uri = request.uri;

  // Drop a trailing slash: /work/foo/ -> /work/foo
  if (uri.length > 1 && uri.endsWith('/')) {
    uri = uri.slice(0, -1);
  }

  var lastSegment = uri.substring(uri.lastIndexOf('/') + 1);
  if (uri === '' || uri === '/' || lastSegment.indexOf('.') === -1) {
    request.uri = '/index.html';
  } else {
    request.uri = uri;
  }
  return request;
}
