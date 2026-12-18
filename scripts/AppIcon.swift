import AppKit

// Coordinates are in a 1024 pt square with the origin in the bottom left.
func icon(_ size: Int, _ file: String) throws {
    let ctx = CGContext(data:nil,width:size,height:size,bitsPerComponent:8,bytesPerRow:0,space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGImageAlphaInfo.noneSkipLast.rawValue)!
    ctx.scaleBy(x:CGFloat(size)/1024,y:CGFloat(size)/1024)
    let dark = CGColor(red:0.06,green:0.16,blue:0.21,alpha:1)
    let mint = CGColor(red:0.67,green:0.96,blue:0.8,alpha:1)
    ctx.setFillColor(dark)
    ctx.fill(CGRect(x:0,y:0,width:1024,height:1024))
    ctx.setStrokeColor(mint)
    ctx.setLineWidth(21)
    for r in [385,460] {
        ctx.strokeEllipse(in:CGRect(x:512-r,y:512-r,width:2*r,height:2*r))
    }
    ctx.setFillColor(mint)
    ctx.move(to:CGPoint(x:512,y:195))
    ctx.addCurve(to:CGPoint(x:268,y:593), control1:CGPoint(x:415,y:285), control2:CGPoint(x:268,y:456))
    ctx.addArc(center:CGPoint(x:512,y:593),radius:244,startAngle:.pi,endAngle:0,clockwise:true)
    ctx.addCurve(to:CGPoint(x:512,y:195),control1:CGPoint(x:756,y:456),control2:CGPoint(x:609,y:285))
    ctx.fillPath()
    ctx.setFillColor(dark)
    ctx.fillEllipse(in:CGRect(x:353,y:434,width:318,height:318))
    ctx.setFillColor(mint)
    ctx.fillEllipse(in:CGRect(x:420,y:501,width:184,height:184))
    ctx.setFillColor(CGColor(gray:1,alpha:1))
    ctx.fillEllipse(in:CGRect(x:521,y:601,width:47,height:47))
    let bitmap=NSBitmapImageRep(cgImage:ctx.makeImage()!)
    try bitmap.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:file))
}
for (density,size) in ["mdpi":48,"hdpi":72,"xhdpi":96,"xxhdpi":144,"xxxhdpi":192] {
    for suffix in ["","_round"] {
        try icon(size,"android/app/src/main/res/mipmap-\(density)/ic_launcher\(suffix).png")
    }
}
try icon(1024,"ios/GPSMapCamera/Images.xcassets/AppIcon.appiconset/GPS.png")
