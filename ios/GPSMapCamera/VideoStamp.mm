#import <React/RCTBridgeModule.h>
#import <AVFoundation/AVFoundation.h>
#import <UIKit/UIKit.h>

@interface VideoStamp : NSObject <RCTBridgeModule>
@end

@implementation VideoStamp
RCT_EXPORT_MODULE()
+ (BOOL)requiresMainQueueSetup { return NO; }

RCT_EXPORT_METHOD(dimensions:(NSString *)path resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject) {
  AVAsset *asset = [AVURLAsset URLAssetWithURL:[NSURL fileURLWithPath:path] options:nil];
  AVAssetTrack *track = [asset tracksWithMediaType:AVMediaTypeVideo].firstObject;
  if (!track) { reject(@"dimensions", @"Missing video track", nil); return; }
  CGSize size = CGSizeApplyAffineTransform(track.naturalSize, track.preferredTransform);
  resolve(@{@"width": @(round(fabs(size.width))), @"height": @(round(fabs(size.height)))});
}

RCT_EXPORT_METHOD(exportClip:(NSString *)path overlay:(NSString *)overlay output:(NSString *)output
                  resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject) {
  AVAsset *asset = [AVURLAsset URLAssetWithURL:[NSURL fileURLWithPath:path] options:nil];
  UIImage *image = [UIImage imageWithContentsOfFile:overlay];
  AVAssetExportSession *session = [[AVAssetExportSession alloc] initWithAsset:asset presetName:AVAssetExportPresetHighestQuality];
  if (!image || !session) { reject(@"export", @"Cannot prepare video stamp", nil); return; }
  AVMutableVideoComposition *composition = [AVMutableVideoComposition videoCompositionWithPropertiesOfAsset:asset];
  CGRect frame = {CGPointZero, composition.renderSize};
  CALayer *parent = [CALayer layer], *video = [CALayer layer], *stamp = [CALayer layer];
  parent.frame = video.frame = stamp.frame = frame;
  stamp.contents = (__bridge id)image.CGImage;
  [parent addSublayer:video];
  [parent addSublayer:stamp];
  composition.animationTool = [AVVideoCompositionCoreAnimationTool videoCompositionCoreAnimationToolWithPostProcessingAsVideoLayer:video inLayer:parent];
  session.videoComposition = composition;
  session.outputURL = [NSURL fileURLWithPath:output];
  session.outputFileType = AVFileTypeMPEG4;
  [session exportAsynchronouslyWithCompletionHandler:^{
    if (session.status == AVAssetExportSessionStatusCompleted) resolve(@YES);
    else reject(@"export", @"Cannot export video stamp", session.error);
  }];
}
@end
