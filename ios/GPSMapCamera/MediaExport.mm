#import <React/RCTBridgeModule.h>
#import <Photos/Photos.h>

@interface MediaExport : NSObject <RCTBridgeModule>
@end

@implementation MediaExport
RCT_EXPORT_MODULE()
+ (BOOL)requiresMainQueueSetup { return NO; }

RCT_EXPORT_METHOD(savePhoto:(NSString *)path resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject) {
  [PHPhotoLibrary requestAuthorizationForAccessLevel:PHAccessLevelAddOnly handler:^(PHAuthorizationStatus status) {
    if (status != PHAuthorizationStatusAuthorized && status != PHAuthorizationStatusLimited) {
      reject(@"permission", @"Allow adding photos in Settings.", nil);
      return;
    }
    [[PHPhotoLibrary sharedPhotoLibrary] performChanges:^{
      [PHAssetChangeRequest creationRequestForAssetFromImageAtFileURL:[NSURL fileURLWithPath:path]];
    } completionHandler:^(BOOL success, NSError *error) {
      if (success) resolve(@YES);
      else reject(@"gallery", @"Failed to save to Photos.", error);
    }];
  }];
}
@end
