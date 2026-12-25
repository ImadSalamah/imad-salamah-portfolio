// Edge-aware reconstruction for the low-sample Cycles animation sequences.
// Uses the public libwebp C ABI to read/write RGBA with the original alpha.
#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <iterator>
#include <vector>
#include <algorithm>
#include <string>
#include <filesystem>
extern "C" {
 uint8_t *WebPDecodeRGBA(const uint8_t*,size_t,int*,int*);
 size_t WebPEncodeRGBA(const uint8_t*,int,int,int,float,uint8_t**);
 void WebPFree(void*);
}
namespace fs=std::filesystem;
using Byte=uint8_t;
int main(int argc,char**argv) {
 if(argc<3)return 1;
 fs::create_directories(argv[1]);
 float range[256],space[20];
 for(int i=0;i<256;i++) range[i]=std::exp(-i*i/1450.f);
 for(int i=0;i<20;i++) space[i]=std::exp(-i/5.8f);
 #pragma omp parallel for schedule(dynamic)
 for(int n=2;n<argc;n++){
  fs::path input(argv[n]);
  std::ifstream f(input,std::ios::binary);
  std::vector<Byte> data((std::istreambuf_iterator<char>(f)),std::istreambuf_iterator<char>());
  int w,h;Byte* src=WebPDecodeRGBA(data.data(),data.size(),&w,&h);
  if(!src)std::abort();
  std::vector<Byte> out(src,src+w*h*4);
  for(int y=3;y<h-3;y++)for(int x=3;x<w-3;x++) {
    int start=(x+y*w)*4;
    const auto *p=src+start;if(p[3]<128)continue;
    float a=0,r=0,g=0,b=0;
    for(int v=-3;v<=3;v++)for(int u=-3;u<=3;u++){
      const auto *q=p+4*(v*w+u);
      if(q[3]<180)continue;
      int diff=(std::abs(p[0]-q[0])+2*std::abs(p[1]-q[1])+std::abs(p[2]-q[2]))>>2;
      float factor=space[v*v+u*u]*range[diff];
      a+=factor;r+=q[0]*factor;g+=q[1]*factor;b+=q[2]*factor;
    }
    if(a>0.001f){
      float t=.93f/a;
      out[start]=Byte(t*r+.07f*p[0]+.5f);
      out[start+1]=Byte(t*g+.07f*p[1]+.5f);
      out[start+2]=Byte(t*b+.07f*p[2]+.5f);
    }
  }
  Byte* dst=nullptr;
  auto length=WebPEncodeRGBA(out.data(),w,h,w*4,w>600?84:82,&dst);
  if(length==0)std::abort();
  std::ofstream file(fs::path(argv[1])/input.filename(),std::ios::binary);
  file.write(reinterpret_cast<char*>(dst),length);
  WebPFree(src);WebPFree(dst);
 }
}
