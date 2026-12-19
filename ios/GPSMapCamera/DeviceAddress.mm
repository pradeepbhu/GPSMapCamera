#import <React/RCTBridgeModule.h>
#import <CoreLocation/CoreLocation.h>
#import <Contacts/Contacts.h>
#import <Network/Network.h>

@interface DeviceAddress : NSObject <RCTBridgeModule>
@property(nonatomic,strong) nw_path_monitor_t monitor;
@property(atomic,strong) NSNumber *connected;
@property(nonatomic,strong) CLGeocoder *geocoder;
@end

@implementation DeviceAddress
RCT_EXPORT_MODULE()
+ (BOOL)requiresMainQueueSetup { return NO; }
- (dispatch_queue_t)methodQueue { return dispatch_get_main_queue(); }

RCT_EXPORT_METHOD(availability:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject) {
  if (!self.monitor) {
    self.monitor = nw_path_monitor_create();
    nw_path_monitor_set_queue(self.monitor, dispatch_get_main_queue());
    __weak DeviceAddress *owner = self;
    nw_path_monitor_set_update_handler(self.monitor, ^(nw_path_t path) {
      owner.connected = @(nw_path_get_status(path) == nw_path_status_satisfied);
    });
    nw_path_monitor_start(self.monitor);
  }
  dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY, 0), ^{
    NSMutableDictionary *state = [@{@"location": @([CLLocationManager locationServicesEnabled])} mutableCopy];
    if (self.connected) state[@"internet"] = self.connected;
    resolve(state);
  });
}

- (void)dealloc {
  if (_monitor) nw_path_monitor_cancel(_monitor);
}

RCT_EXPORT_METHOD(reverse:(double)latitude longitude:(double)longitude
                  resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject) {
  if (!self.geocoder) self.geocoder = [CLGeocoder new];
  if (self.geocoder.isGeocoding) { resolve(nil); return; }
  CLLocation *location = [[CLLocation alloc] initWithLatitude:latitude longitude:longitude];
  [self.geocoder reverseGeocodeLocation:location completionHandler:^(NSArray<CLPlacemark *> *places, NSError *error) {
    CLPlacemark *place = places.firstObject;
    if (!place || error) { resolve(nil); return; }
    NSString *line = place.postalAddress ?
      [CNPostalAddressFormatter stringFromPostalAddress:place.postalAddress style:CNPostalAddressFormatterStyleMailingAddress] : place.name;
    resolve(@{@"formattedAddress":[line stringByReplacingOccurrencesOfString:@"\n" withString:@", "] ?: @"",
              @"city":place.locality ?: @"", @"country":place.country ?: @""});
  }];
}
@end
