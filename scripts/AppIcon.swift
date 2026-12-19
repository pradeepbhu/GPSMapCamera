import AppKit

// Coordinates are in a 1024 pt square with the origin in the bottom left.
func icon(_ size: Int, _ file: String) throws {
    let ctx = CGContext(data:nil,width:size,height:size,bitsPerComponent:8,bytesPerRow:0,space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGImageAlphaInfo.noneSkipLast.rawValue)!
    ctx.scaleBy(x:CGFloat(size)/1024,y:CGFloat(size)/1024)
    let dark = CGColor(red:0,green:0.47,blue:0.37,alpha:1)
    let mint = CGColor(red:0.67,green:0.96,blue:0.8,alpha:1)
    ctx.setFillColor(dark)
    ctx.fill(CGRect(x:0,y:0,width:1024,height:1024))
    ctx.setFillColor(CGColor(gray:1,alpha:1))
    ctx.move(to:CGPoint(x:512,y:195))
    ctx.addCurve(to:CGPoint(x:268,y:593), control1:CGPoint(x:415,y:285), control2:CGPoint(x:268,y:456))
    ctx.addArc(center:CGPoint(x:512,y:593),radius:244,startAngle:.pi,endAngle:0,clockwise:true)
    ctx.addCurve(to:CGPoint(x:512,y:195),control1:CGPoint(x:756,y:456),control2:CGPoint(x:609,y:285))
    ctx.fillPath()
    ctx.setFillColor(dark)
    ctx.fillEllipse(in:CGRect(x:336,y:417,width:352,height:352))
    ctx.setFillColor(mint)
    ctx.fillEllipse(in:CGRect(x:400,y:481,width:224,height:224))
    ctx.setFillColor(CGColor(gray:1,alpha:1))
    ctx.fillEllipse(in:CGRect(x:526,y:613,width:78,height:78))
    let bitmap=NSBitmapImageRep(cgImage:ctx.makeImage()!)
    try bitmap.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:file))
}
for (density,size) in ["mdpi":48,"hdpi":72,"xhdpi":96,"xxhdpi":144,"xxxhdpi":192] {
    for suffix in ["","_round"] {
        try icon(size,"android/app/src/main/res/mipmap-\(density)/ic_launcher\(suffix).png")
    }
}
try icon(1024,"ios/GPSMapCamera/Images.xcassets/AppIcon.appiconset/GPS.png")
// Inline the launcher mark so the stamp renderer never needs Metro or a network fetch.
let stampIcon = try Data(contentsOf: URL(fileURLWithPath: "android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png"))
try Data(("{\"png\":\"" + stampIcon.base64EncodedString() + "\"}\n").utf8).write(to: URL(fileURLWithPath: "config/stampIcon.json"))
