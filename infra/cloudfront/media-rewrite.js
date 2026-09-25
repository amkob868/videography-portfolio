// CloudFront Function (viewer-request) for the /media/* behaviour.
//
// Public URL:  https://<site>/media/concert.mp4
// S3 object:   s3://<media-bucket>/concert.mp4
//
// CloudFront forwards the full viewer path to the origin, so without this rewrite every
// object would have to live under a "media/" prefix in the bucket. Stripping the prefix keeps
// bucket keys identical to the local ./media folder (and to `aws s3 sync media/ s3://bucket/`).
function handler(event) {
  var request = event.request;
  if (request.uri.indexOf('/media/') === 0) {
    request.uri = request.uri.substring('/media'.length);
  }
  return request;
}
